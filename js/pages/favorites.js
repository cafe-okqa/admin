(function () {
  var grid = document.getElementById("f-grid");
  var empty = document.getElementById("f-empty");

  function render() {
    var list = UI.Favs.list();
    grid.innerHTML = "";
    grid.hidden = !list.length;
    empty.hidden = list.length > 0;
    list.forEach(function (p, i) {
      grid.appendChild(UI.productCard(p, i, render));
    });
  }
  render();
})();
