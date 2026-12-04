function apiRequest(path, method = "GET", data) {
  const token = sessionStorage.getItem("token");

  return $.ajax({
    url: "../backend" + path,
    method,
    dataType: "json",
    contentType: "application/json",
    data: JSON.stringify(data),
    headers: token ? { Authorization: "Bearer " + token } : {}
  }).fail(function (xhr) {
    if (xhr.status === 401 && !path.startsWith("/auth/") &&
        sessionStorage.getItem("token") === token) {
      redirectOnUnauthorized(xhr);
    }
  });
}

function showError(xhr, target, fallback) {
  target.text(xhr.responseJSON?.message || fallback).prop("hidden", false);
}

function redirectOnUnauthorized(xhr) {
  if (xhr.status !== 401) {
    return false;
  }

  sessionStorage.removeItem("token");
  updateNavigation(null);
  window.location.hash = "login";
  return true;
}

async function loadProfile() {
  const details = $("#profile-details").prop("hidden", true);
  const message = $("#profile-message").text("Loading profile...").prop("hidden", false);
  const ordersMessage = $("#profile-orders-message").empty().prop("hidden", true);
  const list = $("#profile-orders").empty();
  const badgeColors = {
    pending: "bg-warning text-dark",
    paid: "bg-primary",
    shipped: "bg-info text-dark",
    completed: "bg-success",
    cancelled: "bg-danger"
  };

  let errorTarget = message;

  try {
    const user = await apiRequest("/me");
    $("#profile-name").text(user.full_name);
    $("#profile-email").text(user.email);
    $("#profile-role").text(user.role);
    message.prop("hidden", true);
    details.prop("hidden", false);

    errorTarget = ordersMessage.text("Loading orders...").prop("hidden", false);
    const orders = await apiRequest("/orders");
    const recent = orders
      .filter(order => Number(order.user_id) === Number(user.user_id))
      .sort((first, second) => second.order_date.localeCompare(first.order_date))
      .slice(0, 3);

    ordersMessage.text("No orders yet.").prop("hidden", recent.length > 0);

    for (const order of recent) {
      const item = $("<li>").addClass("list-group-item").appendTo(list);
      const heading = $("<div>").addClass("d-flex justify-content-between gap-2 flex-wrap")
        .appendTo(item);

      $("<span>").text("Order #" + order.order_id).appendTo(heading);
      $("<span>").addClass("badge text-capitalize " + (badgeColors[order.status] || "bg-secondary"))
        .text(order.status).appendTo(heading);

      const total = Number(order.total_amount).toFixed(2) + " EUR";
      const summary = $("<small>").addClass("text-muted").text(total).appendTo(item);

      apiRequest("/order-items?order_id=" + encodeURIComponent(order.order_id))
        .done(function (items) {
          const names = items.map(item => item.product_name).filter(Boolean);
          if (names.length) {
            summary.text(names.join(", ") + " — " + total);
          }
        })
        .fail(redirectOnUnauthorized);
    }
  } catch (xhr) {
    if (!redirectOnUnauthorized(xhr)) {
      showError(xhr, errorTarget, "Unable to load profile information.");
    }
  }
}

async function loadProducts() {
  const list = $("#product-list").empty();
  const message = $("#products-message").text("Loading products...");
  const currency = $("#product-currency").off("change").val("EUR").prop("disabled", true);

  function showPrices(rate, code) {
    list.find(".product-price").each(function () {
      $(this).text(($(this).data("price") * rate).toFixed(2) + " " + code);
    });
  }

  try {
    const products = await apiRequest("/products");
    message.text(products.length ? "" : "No products found.");

    for (const product of products) {
      const column = $("<div>").addClass("col-md-4").appendTo(list);
      const card = $("<div>").addClass("card h-100 shadow-sm").appendTo(column);

      if (product.image_url) {
        $("<img>").addClass("card-img-top")
          .attr({ src: product.image_url, alt: product.name }).appendTo(card);
      }

      const body = $("<div>").addClass("card-body").appendTo(card);
      $("<h5>").text(product.name).appendTo(body);
      $("<p>").text(product.description || "").appendTo(body);
      $("<p>").addClass("product-price text-muted")
        .data("price", Number(product.price)).appendTo(body);
      $("<p>").addClass("text-muted").text("Stock: " + product.stock).appendTo(body);
    }

    showPrices(1, "EUR");
    currency.prop("disabled", products.length === 0);

    currency.on("change", async function () {
      const code = this.value;
      message.empty();

      if (code === "EUR") {
        showPrices(1, "EUR");
        return;
      }

      currency.prop("disabled", true);
      try {
        const result = await apiRequest(
          "/currency/convert?amount=1&from=EUR&to=" + encodeURIComponent(code)
        );
        showPrices(Number(result.rate), code);
      } catch (xhr) {
        currency.val("EUR");
        showPrices(1, "EUR");
        showError(xhr, message, "Currency conversion is unavailable.");
      } finally {
        currency.prop("disabled", false);
      }
    });
  } catch (xhr) {
    showError(xhr, message, "Unable to load products.");
  }
}

async function loadCategories() {
  const list = $("#category-list").empty();
  const message = $("#categories-message").text("Loading categories...");
  const addButton = $('#adminCategorySection [data-bs-target="#addCategoryModal"]').hide();
  const actionsHeading = $("#categories-table th").last().hide();

  try {
    let isAdmin = false;

    if (sessionStorage.getItem("token")) {
      const user = await apiRequest("/me");
      isAdmin = user.role === "admin";
    }

    const categories = await apiRequest("/categories");
    addButton.toggle(isAdmin);
    actionsHeading.toggle(isAdmin);
    message.text(categories.length ? "" : "No categories found.");

    for (const category of categories) {
      const row = $("<tr>").appendTo(list);
      $("<td>").text(category.name).appendTo(row);
      $("<td>").text(category.description || "").appendTo(row);

      if (!isAdmin) {
        continue;
      }

      const actions = $("<td>").appendTo(row);

      $("<button>").attr("type", "button")
        .addClass("btn btn-warning btn-sm me-2").text("Edit")
        .on("click", function () {
          $("#edit_category_id").val(category.category_id);
          $("#edit_name").val(category.name);
          $("#edit_description").val(category.description || "");
          openCategoryModal("#editCategoryModal");
        }).appendTo(actions);

      $("<button>").attr("type", "button")
        .addClass("btn btn-danger btn-sm").text("Delete")
        .on("click", function () {
          $("#delete_category_id").val(category.category_id);
          $("#deleteCategoryModal .modal-body > p").first()
            .text("Delete " + category.name + "?");
          openCategoryModal("#deleteCategoryModal");
        }).appendTo(actions);
    }
  } catch (xhr) {
    if (!redirectOnUnauthorized(xhr)) {
      showError(xhr, message, "Unable to load categories.");
    }
  }
}

function openCategoryModal(selector) {
  const modal = $(selector);
  modal.find(".category-error").remove();
  modal.find(".modal-footer .btn-danger").prop("disabled", false);
  bootstrap.Modal.getOrCreateInstance(modal[0]).show();
}

async function saveCategory(modal, button, path, method, data) {
  modal.find(".category-error").remove();
  button.prop("disabled", true);

  const instance = bootstrap.Modal.getOrCreateInstance(modal[0]);

  try {
    await apiRequest(path, method, data);
    instance.hide();
    await loadCategories();
  } catch (xhr) {
    if (xhr.status === 401) {
      instance.hide();
      redirectOnUnauthorized(xhr);
      return;
    }

    const message = $("<p>").addClass("category-error text-danger mb-0")
      .attr("role", "alert").appendTo(modal.find(".modal-body"));
    showError(xhr, message, "Unable to save category changes.");
  } finally {
    button.prop("disabled", false);
  }
}

$(function () {
  const app = $.spapp({ defaultView: "home", templateDir: "views/" });
    const loaders = {
    home: loadHome,
    profile: loadProfile,
    products: loadProducts,
    categories: loadCategories,
    reviews: loadReviews,
    orders: loadOrders,
    dashboard: function () { return loadDashboard(); }
  };

  $("#spapp > section").each(function () {
    const view = this.id;
    app.route({
      view,
      load: view + ".html" + (view === "home" || view === "contact" ? "?v=2" : ""),
      onReady: loaders[view] || function () {}
    });
  });

  setupNavigation();
  app.run();
});

$(document).on("submit", "#loginForm, #registerForm", async function (event) {
  event.preventDefault();

  const form = $(this);
  const isLogin = this.id === "loginForm";
  const data = {
    email: form.find('[name="email"]').val(),
    password: form.find('[name="password"]').val()
  };

  if (!isLogin) {
    data.full_name = form.find('[name="name"]').val();
  }

  form.find(".auth-message").remove();
  const message = $("<p>").addClass("auth-message alert mt-3")
    .attr("role", "status").appendTo(form);
  const submit = form.find('button[type="submit"]').prop("disabled", true);

  try {
    const response = await apiRequest(
      isLogin ? "/auth/login" : "/auth/register", "POST", data
    );

    if (isLogin) {
      sessionStorage.setItem("token", response.token);
      updateNavigation(response.user);
      form.find('[name="password"]').val("");
      message.addClass("alert-success").text("Login successful.");
    } else {
      form[0].reset();
      message.addClass("alert-success").text("Account created. You can now sign in.");
    }
  } catch (xhr) {
    message.addClass("alert-danger");
    showError(xhr, message, "Request failed. Please try again.");
  } finally {
    submit.prop("disabled", false);
  }
});

$(document).on("submit", "#addCategoryForm, #editCategoryForm", function (event) {
  event.preventDefault();

  const form = $(this);
  const isEdit = this.id === "editCategoryForm";
  const id = $("#edit_category_id").val();
  const path = isEdit ? "/category/" + encodeURIComponent(id) : "/categories";
  const data = {
    name: form.find('[name="name"]').val().trim(),
    description: form.find('[name="description"]').val().trim()
  };

  saveCategory(
    form.closest(".modal"),
    form.find('button[type="submit"]'),
    path,
    isEdit ? "PATCH" : "POST",
    data
  );
});

$(document).on("click", "#deleteCategoryModal .modal-footer .btn-danger", function () {
  const id = $("#delete_category_id").val();
  saveCategory($("#deleteCategoryModal"), $(this), "/category/" + encodeURIComponent(id), "DELETE");
});

$(document).on("show.bs.modal", "#addCategoryModal", function () {
  $("#addCategoryForm")[0].reset();
  $(this).find(".category-error").remove();
});

$(document).on(
  "submit",
  "#spapp form:not(#loginForm, #registerForm, #addCategoryForm, #editCategoryForm)",
  function (event) {
    event.preventDefault();
  }
);

async function loadReviews() {
  const list = $("#review-list").empty();
  const message = $("#reviews-message").text("Loading reviews...");

  try {
    const [reviews, products] = await Promise.all([
      apiRequest("/reviews"),
      apiRequest("/products")
    ]);
    const names = new Map(products.map(product => [String(product.product_id), product.name]));


    message.text(reviews.length ? "" : "No reviews yet.");

    for (const review of reviews) {
      const card = $("<div>").addClass("review-card").appendTo(list);
      const product = names.get(String(review.product_id)) || "Product";
      const author = review.user_name || "Customer";
      const rating = Number(review.rating);

      $("<div>").addClass("review-meta").text(author + " — " + product).appendTo(card);
      $("<div>").addClass("stars")
        .attr("aria-label", rating + " out of 5 stars")
        .text("★".repeat(rating) + "☆".repeat(5 - rating))
        .appendTo(card);
      $("<p>").addClass("review-text").text(review.comment || "").appendTo(card);
    }
  } catch (xhr) {
    showError(xhr, message, "Unable to load reviews.");
  }
}

async function loadOrders() {
  const list = $("#orders-list");
  const message = $("#orders-message");
  const form = $("#trackOrderForm");
  const showAll = $("#show-all-orders");
  const buttons = form.find("button");
  const template = $("#order-template")[0];
  const badgeColors = {
    pending: "bg-warning text-dark",
    paid: "bg-primary",
    shipped: "bg-info text-dark",
    completed: "bg-success",
    cancelled: "bg-danger"
  };

  function money(amount) {
    return Number(amount).toFixed(2) + " EUR";
  }

  async function renderOrder(order, products) {
    const card = $(template.content.firstElementChild.cloneNode(true));
    card.find(".order-number").text("Order #" + order.order_id);
    card.find(".order-date").text("Placed on " + order.order_date);
    card.find(".order-status")
      .addClass(badgeColors[order.status] || "bg-secondary")
      .text(order.status);
    card.find(".order-total").text("Total: " + money(order.total_amount));

    const rows = card.find(".order-items");
    const status = card.find(".order-items-message").text("Loading items...");
    list.append(card);

    try {
      const items = await apiRequest(
        "/order-items?order_id=" + encodeURIComponent(order.order_id)
      );

      status.text(items.length ? "" : "No items in this order.");

      for (const item of items) {
        const product = products.get(String(item.product_id));
        const name = item.product_name || product?.name || "Product #" + item.product_id;
        const row = $("<tr>").appendTo(rows);
        const productCell = $("<div>").addClass("d-flex align-items-center")
          .appendTo($("<td>").appendTo(row));

        if (product?.image_url) {
          $("<img>").addClass("me-3 rounded object-fit-cover")
            .attr({ src: product.image_url, alt: "", width: 60, height: 60 })
            .appendTo(productCell);
        }

        $("<strong>").text(name).appendTo(productCell);
        $("<td>").text(money(item.unit_price)).appendTo(row);
        $("<td>").text(item.quantity).appendTo(row);
        $("<td>").text(money(item.unit_price * item.quantity)).appendTo(row);
      }
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, status, "Unable to load order items.");
      }
    }
  }

  async function showOrders(id) {
    list.empty();
    message.text("Loading orders...");
    buttons.prop("disabled", true);

    try {
      const path = id ? "/order/" + encodeURIComponent(id) : "/orders";
      const result = await apiRequest(path);
      const orders = id ? [result] : result;

      if (!orders.length) {
        message.text("No orders yet.");
        return;
      }

      const products = await apiRequest("/products");
      const productsById = new Map(
        products.map(product => [String(product.product_id), product])
      );

      message.empty();
      await Promise.all(orders.map(order => renderOrder(order, productsById)));
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, message, "Unable to load orders.");
      }
    } finally {
      buttons.prop("disabled", false);
    }
  }

  buttons.prop("disabled", true);
  form.off("submit.orders").on("submit.orders", function (event) {
    event.preventDefault();
    showOrders($("#track-order-id").val());
  });

  showAll.off("click.orders").on("click.orders", function () {
    form[0].reset();
    showOrders();
  });

  try {
    const user = await apiRequest("/me");
    $("#orders-title").text(user.role === "admin" ? "Orders" : "My Orders");
    await showOrders();
  } catch (xhr) {
    if (!redirectOnUnauthorized(xhr)) {
      showError(xhr, message, "Unable to load orders.");
    }
  } finally {
    buttons.prop("disabled", false);
  }
}

function updateNavigation(user) {
  const nav = $("#navMenu");
  nav.find('a[href="#orders"], a[href="#profile"]').closest("li")
    .toggleClass("d-none", !user);
  nav.find('a[href="#dashboard"]').closest("li")
    .toggleClass("d-none", user?.role !== "admin");
  nav.find('a[href="#login"], a[href="#register"]')
    .toggleClass("d-none", Boolean(user));
  $("#logout-button").toggleClass("d-none", !user);
}

async function setupNavigation() {
  const auth = $("#authButtonsContainer");
  $("<button>").attr({ id: "logout-button", type: "button" })
    .addClass("btn btn-light d-none").text("Log out")
    .on("click", function () {
      sessionStorage.removeItem("token");
      $("#loginForm .auth-message").remove();
      updateNavigation(null);
      window.location.hash = "login";
    }).appendTo(auth);

  updateNavigation(null);

  const token = sessionStorage.getItem("token");
  if (!token) {
    return;
  }

  try {
    const user = await apiRequest("/me");
    if (sessionStorage.getItem("token") === token) {
      updateNavigation(user);
    }
  } catch (xhr) {
    if (xhr.status === 401 && sessionStorage.getItem("token") === token) {
      sessionStorage.removeItem("token");
    }
  }
}

async function loadHome() {
  const list = $("#home-categories").empty();
  const message = $("#home-categories-message").text("Loading collections...");

  try {
    const categories = await apiRequest("/categories");
    message.text(categories.length ? "" : "No collections available.");

    for (const category of categories) {
      const column = $("<div>").addClass("col-md-4").appendTo(list);
      const card = $("<div>").addClass("card p-3 service-card h-100").appendTo(column);
      $("<h5>").text(category.name).appendTo(card);
      $("<p>").addClass("small text-muted").text(category.description || "").appendTo(card);
    }
  } catch (xhr) {
    showError(xhr, message, "Unable to load collections.");
  }
}
