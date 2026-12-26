async function loadDashboard() {
  const content = $("#dashboard-content").prop("hidden", true);
  const message = $("#dashboard-message").text("Loading dashboard...");
  const form = $("#dashboard-product-form").prop("hidden", true);
  const formMessage = $("#product-form-message");
  const list = $("#dashboard-products").empty();

  function openForm(product) {
    form[0].reset();
    formMessage.empty();
    $("#product-form-title").text(product ? "Edit Product" : "Add Product");

    for (const input of form[0].elements) {
      if (input.name) {
        input.value = product?.[input.name] ?? (input.name === "stock" ? 0 : "");
      }
    }

    form.prop("hidden", false).find('[name="name"]').trigger("focus");
  }

  async function save(method, path, data, target, button) {
    target.empty();
    button.prop("disabled", true);
    try {
      await apiRequest(path, method, data);
      await loadDashboard();
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, target, "Unable to save product changes.");
      }
    } finally {
      button.prop("disabled", false);
    }
  }

  try {
    const user = await apiRequest("/me");
    if (user.role !== "admin") {
      message.text("Access denied.");
      return;
    }

    const [products, categories, orders, users, reviews, orderItems] = await Promise.all([
      apiRequest("/products"), apiRequest("/categories"),
      apiRequest("/orders"), apiRequest("/users"), apiRequest("/reviews"), apiRequest("/order-items")
    ]);
    $("#dashboard-product-count").text(products.length);
    $("#dashboard-order-count").text(orders.length);
    $("#dashboard-user-count").text(users.length);

    const names = new Map();
    const select = form.find('[name="category_id"]').empty();
    select.append($("<option>").val("").text("Select a category"));
    for (const category of categories) {
      names.set(String(category.category_id), category.name);
      $("<option>").val(category.category_id).text(category.name).appendTo(select);
    }

    for (const product of products) {
      const row = $("<tr>").appendTo(list);
      $("<td>").text(product.name).appendTo(row);
      $("<td>").text(names.get(String(product.category_id)) || "").appendTo(row);
      $("<td>").text(Number(product.price).toFixed(2) + " EUR").appendTo(row);
      $("<td>").text(product.stock).appendTo(row);
      const actions = $("<td>").appendTo(row);
      $("<button>").attr("type", "button").addClass("btn btn-warning btn-sm me-2")
        .text("Edit").on("click", () => openForm(product)).appendTo(actions);
      $("<button>").attr("type", "button").addClass("btn btn-danger btn-sm")
        .text("Delete").on("click", function () {
          if (window.confirm("Delete " + product.name + "?")) {
            save("DELETE", "/product/" + product.product_id, undefined, message, $(this));
          }
        }).appendTo(actions);
    }

    $("#add-product").off("click.dashboard").on("click.dashboard", () => openForm());
    $("#cancel-product").off("click.dashboard").on("click.dashboard", () => form.prop("hidden", true));
    form.off("submit.dashboard").on("submit.dashboard", function (event) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(this));
      const id = data.product_id;
      delete data.product_id;
      save(id ? "PATCH" : "POST", id ? "/product/" + id : "/products",
        data, formMessage, form.find('[type="submit"]'));
    });

    message.text(products.length ? "" : "No products found.");
    renderDashboardUsers(users, user.user_id);
    renderDashboardReviews(reviews, products, users);
    renderDashboardOrders(orders, orderItems, products, users);
    content.prop("hidden", false);
  } catch (xhr) {
    if (!redirectOnUnauthorized(xhr)) {
      showError(xhr, message, "Unable to load dashboard.");
    }
  }
}

function renderDashboardUsers(users, adminId) {
  $("#dashboard-users-section").remove();

  const section = $("<section>").attr("id", "dashboard-users-section")
    .addClass("mt-5").appendTo("#dashboard-content");
  $("<h3>").text("Manage Users").appendTo(section);
  const message = $("<p>").attr("role", "status").appendTo(section);
  const add = $("<button>").attr("type", "button").addClass("btn btn-primary mb-3")
    .text("Add User").appendTo(section);
  const form = $("<form>").addClass("card p-3 mb-3").prop("hidden", true).appendTo(section);
  const formTitle = $("<h4>").appendTo(form);
  const fields = {};

  for (const [name, label, type] of [
    ["full_name", "Full name", "text"],
    ["email", "Email", "email"],
    ["password", "Password", "password"],
    ["role", "Role", "select"]
  ]) {
    const wrapper = $("<label>").addClass("form-label").text(label).appendTo(form);
    if (type === "select") {
      fields[name] = $("<select>").addClass("form-select").appendTo(wrapper);
      fields[name].append($("<option>").val("customer").text("Customer"));
      fields[name].append($("<option>").val("admin").text("Admin"));
    } else {
      fields[name] = $("<input>").attr("type", type).addClass("form-control").appendTo(wrapper);
    }
    fields[name].attr("name", name);
  }

  fields.full_name.attr({ required: true, maxlength: 100 });
  fields.email.attr({ required: true, maxlength: 120 });
  fields.password.attr({ maxlength: 72 });
  const formMessage = $("<p>").addClass("text-danger").attr("role", "status").appendTo(form);
  const controls = $("<div>").appendTo(form);
  const submit = $("<button>").attr("type", "submit").addClass("btn btn-primary me-2")
    .text("Save").appendTo(controls);
  $("<button>").attr("type", "button").addClass("btn btn-secondary")
    .text("Cancel").on("click", () => form.prop("hidden", true)).appendTo(controls);

  let editing = null;

  function openForm(user) {
    editing = user || null;
    form[0].reset();
    formMessage.empty();
    formTitle.text(editing ? "Edit User" : "Add User");
    fields.full_name.val(user?.full_name ?? "");
    fields.email.val(user?.email ?? "");
    fields.role.val(user?.role ?? "customer");
    fields.password.prop("required", !editing)
      .attr("placeholder", editing ? "Leave blank to keep the password" : "");
    form.prop("hidden", false);
    fields.full_name.trigger("focus");
  }

  async function changeUser(path, method, data, target, button) {
    target.empty();
    button.prop("disabled", true);
    try {
      await apiRequest(path, method, data);
      await loadDashboard();
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, target, "Unable to save user changes.");
      }
    } finally {
      button.prop("disabled", false);
    }
  }

  add.on("click", () => openForm());
  form.on("submit", function (event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(this));
    if (editing && !data.password) {
      delete data.password;
    }

    const path = editing ? "/user/" + encodeURIComponent(editing.user_id) : "/users";
    changeUser(path, editing ? "PATCH" : "POST", data, formMessage, submit);
  });

  const wrapper = $("<div>").addClass("table-responsive").appendTo(section);
  const table = $("<table>").addClass("table table-striped align-middle").appendTo(wrapper);
  const header = $("<tr>").appendTo($("<thead>").appendTo(table));
  for (const label of ["Name", "Email", "Role", "Actions"]) {
    $("<th>").attr("scope", "col").text(label).appendTo(header);
  }
  const body = $("<tbody>").appendTo(table);

  for (const user of users) {
    const row = $("<tr>").appendTo(body);
    $("<td>").text(user.full_name).appendTo(row);
    $("<td>").text(user.email).appendTo(row);
    $("<td>").text(user.role).appendTo(row);
    const actions = $("<td>").appendTo(row);
    if (String(user.user_id) === String(adminId)) {
      actions.text("Signed-in account");
      continue;
    }

    $("<button>").attr("type", "button").addClass("btn btn-warning btn-sm me-2")
      .text("Edit").on("click", () => openForm(user)).appendTo(actions);
    $("<button>").attr("type", "button").addClass("btn btn-danger btn-sm")
      .text("Delete").on("click", function () {
        if (window.confirm("Delete " + user.full_name + "?")) {
          changeUser("/user/" + encodeURIComponent(user.user_id), "DELETE", undefined, message, $(this));
        }
      }).appendTo(actions);
  }
}

function renderDashboardReviews(reviews, products, users) {
  $("#dashboard-reviews-section").remove();
  const section = $("<section>").attr("id", "dashboard-reviews-section")
    .addClass("mt-5").appendTo("#dashboard-content");
  $("<h3>").text("Manage Reviews").appendTo(section);
  const message = $("<p>").attr("role", "status").appendTo(section);
  const add = $("<button>").attr("type", "button").addClass("btn btn-primary mb-3")
    .text("Add Review").appendTo(section);
  const form = $("<form>").addClass("card p-3 mb-3").prop("hidden", true).appendTo(section);
  const heading = $("<h4>").appendTo(form);
  const productNames = new Map(products.map(product => [String(product.product_id), product.name]));
  const userNames = new Map(users.map(user => [String(user.user_id), user.full_name]));

  function field(label, input) {
    const wrapper = $("<label>").addClass("form-label").text(label).appendTo(form);
    return input.appendTo(wrapper);
  }

  function select(label, name, options) {
    const input = $("<select>").attr({ name, required: true }).addClass("form-select");
    input.append($("<option>").val("").text("Select " + label.toLowerCase()));
    for (const [id, text] of options) {
      input.append($("<option>").val(id).text(text));
    }
    return field(label, input);
  }

  const productInput = select("Product", "product_id", productNames);
  const userInput = select("Author", "user_id", userNames);
  const ratingInput = field("Rating", $("<input>").addClass("form-control")
    .attr({ name: "rating", type: "number", min: 1, max: 5, step: 1, required: true }));
  const comment = field("Comment", $("<textarea>").attr("name", "comment").addClass("form-control"));
  const formMessage = $("<p>").addClass("text-danger").attr("role", "status").appendTo(form);
  const controls = $("<div>").appendTo(form);
  const submit = $("<button>").attr("type", "submit").addClass("btn btn-primary me-2")
    .text("Save").appendTo(controls);
  $("<button>").attr("type", "button").addClass("btn btn-secondary").text("Cancel")
    .on("click", () => form.prop("hidden", true)).appendTo(controls);

  let editingId = null;

  function openForm(review) {
    form[0].reset();
    formMessage.empty();
    editingId = review?.review_id ?? null;
    heading.text(editingId ? "Edit Review" : "Add Review");
    productInput.val(String(review?.product_id ?? ""));
    userInput.val(String(review?.user_id ?? ""));
    ratingInput.val(review?.rating ?? 5);
    comment.val(review?.comment ?? "");
    form.prop("hidden", false);
    productInput.trigger("focus");
  }

  async function save(path, method, data, target, button) {
    target.empty();
    button.prop("disabled", true);
    try {
      await apiRequest(path, method, data);
      await loadDashboard();
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, target, "Unable to save review changes.");
      }
    } finally {
      button.prop("disabled", false);
    }
  }

  add.on("click", () => openForm());
  form.on("submit", function (event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(this));
    const path = editingId ? "/review/" + encodeURIComponent(editingId) : "/reviews";
    save(path, editingId ? "PATCH" : "POST", data, formMessage, submit);
  });

  const wrapper = $("<div>").addClass("table-responsive").appendTo(section);
  const table = $("<table>").addClass("table table-striped align-middle").appendTo(wrapper);
  const header = $("<tr>").appendTo($("<thead>").appendTo(table));
  for (const label of ["Product", "Author", "Rating", "Comment", "Actions"]) {
    $("<th>").attr("scope", "col").text(label).appendTo(header);
  }
  const body = $("<tbody>").appendTo(table);

  for (const review of reviews) {
    const row = $("<tr>").appendTo(body);
    $("<td>").text(productNames.get(String(review.product_id)) || "").appendTo(row);
    $("<td>").text(review.user_name || userNames.get(String(review.user_id)) || "").appendTo(row);
    $("<td>").text(review.rating).appendTo(row);
    $("<td>").text(review.comment || "").appendTo(row);
    const actions = $("<td>").appendTo(row);
    $("<button>").attr("type", "button").addClass("btn btn-warning btn-sm me-2")
      .text("Edit").on("click", () => openForm(review)).appendTo(actions);
    $("<button>").attr("type", "button").addClass("btn btn-danger btn-sm")
      .text("Delete").on("click", function () {
        if (window.confirm("Delete this review?")) {
          save("/review/" + encodeURIComponent(review.review_id), "DELETE", undefined, message, $(this));
        }
      }).appendTo(actions);
  }
}

function renderDashboardOrders(orders, orderItems, products, users) {
  const userNames = new Map(users.map(user => [String(user.user_id), user.full_name]));
  const productNames = new Map(products.map(product => [String(product.product_id), product.name]));
  const pendingOrders = new Map(orders
    .filter(order => order.status === "pending")
    .map(order => [String(order.order_id), "Order #" + order.order_id]));
  const statuses = new Map(["pending", "paid", "shipped", "completed", "cancelled"]
    .map(status => [status, status.charAt(0).toUpperCase() + status.slice(1)]));
  const money = value => Number(value).toFixed(2) + " EUR";

  const buyer = { name: "user_id", label: "Customer", options: userNames };
  const status = { name: "status", label: "Status", options: statuses };
  const order = { name: "order_id", label: "Pending order", options: pendingOrders };
  const product = { name: "product_id", label: "Product", options: productNames };
  const quantity = { name: "quantity", label: "Quantity" };

  renderOrderAdminSection({
    name: "Order",
    collection: "orders",
    resource: "order",
    id: "order_id",
    rows: orders,
    columns: ["Order ID", "Customer", "Status", "Total"],
    values: row => [row.order_id, userNames.get(String(row.user_id)), row.status, money(row.total_amount)],
    addFields: [buyer],
    editFields: [buyer, status],
    canChange: () => true
  });

  renderOrderAdminSection({
    name: "Order Item",
    collection: "order-items",
    resource: "order-item",
    id: "order_item_id",
    rows: orderItems,
    columns: ["Order ID", "Product", "Quantity", "Unit price"],
    values: row => [row.order_id, productNames.get(String(row.product_id)), row.quantity, money(row.unit_price)],
    addFields: [order, product, quantity],
    editFields: [quantity],
    canChange: row => pendingOrders.has(String(row.order_id)),
    canAdd: pendingOrders.size > 0 && productNames.size > 0
  });
}

function renderOrderAdminSection(config) {
  const sectionId = "dashboard-" + config.collection + "-section";
  $("#" + sectionId).remove();
  const section = $("<section>").attr("id", sectionId).addClass("mt-5")
    .appendTo("#dashboard-content");
  $("<h3>").text("Manage " + config.name + "s").appendTo(section);
  const message = $("<p>").attr("role", "status").appendTo(section);
  const editor = $("<div>").appendTo(section);
  const add = $("<button>").attr("type", "button").addClass("btn btn-primary mb-3")
    .text("Add " + config.name).prop("disabled", config.canAdd === false);
  add.insertBefore(editor).on("click", () => openEditor());
  if (config.canAdd === false) {
    message.text("A pending order and a product are required to add an item.");
  }

  function rowPath(row) {
    return "/" + config.resource + "/" + encodeURIComponent(row[config.id]);
  }

  async function save(path, method, data, target, button) {
    target.empty();
    button.prop("disabled", true);
    try {
      await apiRequest(path, method, data);
      await loadDashboard();
    } catch (xhr) {
      if (!redirectOnUnauthorized(xhr)) {
        showError(xhr, target, "Unable to save changes.");
      }
    } finally {
      button.prop("disabled", false);
    }
  }

  function openEditor(row) {
    editor.empty();
    const form = $("<form>").addClass("card p-3 mb-3").appendTo(editor);
    $("<h4>").text((row ? "Edit " : "Add ") + config.name).appendTo(form);
    const fields = row ? config.editFields : config.addFields;

    for (const field of fields) {
      const label = $("<label>").addClass("form-label").text(field.label).appendTo(form);
      const input = field.options
        ? $("<select>").addClass("form-select")
        : $("<input>").attr({ type: "number", min: 1, max: 2147483647, step: 1 }).addClass("form-control");

      if (field.options) {
        input.append($("<option>").val("").text("Select " + field.label.toLowerCase()));
        for (const [value, text] of field.options) {
          input.append($("<option>").val(value).text(text));
        }
      }

      input.attr({ name: field.name, required: true })
        .val(row?.[field.name] ?? (field.name === "quantity" ? "1" : ""))
        .appendTo(label);
    }

    const error = $("<p>").addClass("text-danger").attr("role", "status").appendTo(form);
    const controls = $("<div>").appendTo(form);
    const submit = $("<button>").attr("type", "submit").addClass("btn btn-primary me-2")
      .text("Save").appendTo(controls);
    $("<button>").attr("type", "button").addClass("btn btn-secondary").text("Cancel")
      .on("click", () => editor.empty()).appendTo(controls);

    form.on("submit", function (event) {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(this));
      save(row ? rowPath(row) : "/" + config.collection, row ? "PATCH" : "POST", data, error, submit);
    });
  }

  const wrapper = $("<div>").addClass("table-responsive").appendTo(section);
  const table = $("<table>").addClass("table table-striped align-middle").appendTo(wrapper);
  const header = $("<tr>").appendTo($("<thead>").appendTo(table));
  for (const label of [...config.columns, "Actions"]) {
    $("<th>").attr("scope", "col").text(label).appendTo(header);
  }
  const body = $("<tbody>").appendTo(table);

  for (const record of config.rows) {
    const row = $("<tr>").appendTo(body);
    for (const value of config.values(record)) {
      $("<td>").text(value ?? "").appendTo(row);
    }
    const actions = $("<td>").appendTo(row);
    if (!config.canChange(record)) {
      actions.text("Pending orders only");
      continue;
    }
    $("<button>").attr("type", "button").addClass("btn btn-warning btn-sm me-2")
      .text("Edit").on("click", () => openEditor(record)).appendTo(actions);
    $("<button>").attr("type", "button").addClass("btn btn-danger btn-sm")
      .text("Delete").on("click", function () {
        if (window.confirm("Delete this " + config.name.toLowerCase() + "?")) {
          save(rowPath(record), "DELETE", undefined, message, $(this));
        }
      }).appendTo(actions);
  }
}
