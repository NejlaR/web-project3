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
