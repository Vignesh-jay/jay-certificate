(() => {
  try {
    const savedTheme = localStorage.getItem("jay-certificates-theme");

    document.documentElement.setAttribute(
      "data-theme",
      savedTheme === "dark" ? "dark" : "light",
    );
  } catch (error) {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();
