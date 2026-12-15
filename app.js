document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".header-sito");

  if (header) {
    const aggiornaHeaderScroll = () => {
      if (window.scrollY > 30) {
        header.classList.add("is-scrolled");
      } else {
        header.classList.remove("is-scrolled");
      }
    };

    aggiornaHeaderScroll();
    window.addEventListener("scroll", aggiornaHeaderScroll, { passive: true });
  }
});
