/* POST LIST */

(function () {

  "use strict";

  /* CATEGORY SETTINGS */

  const categorySettings = {

    activity: {

      parent: "activity",
      title: "Activity",
      type: null,
      file: "activity.html"

    },

    running: {

      parent: "activity",
      title: "Running",
      type: "Running",
      file: "running.html"

    },

    hiking: {

      parent: "activity",
      title: "Hiking",
      type: "Hiking",
      file: "hiking.html"

    },

    summary: {

      parent: "activity",
      title: "Summary",
      type: "Summary",
      file: "summary.html"

    },

    reflections: {

      parent: "reflections",
      title: "Reflections",
      type: null,
      file: "reflections.html"

    },

    films: {

      parent: "reflections",
      title: "Films",
      type: "Film",
      file: "films.html"

    },

    books: {

      parent: "reflections",
      title: "Books",
      type: "Book",
      file: "books.html"

    },

    papers: {

      parent: "reflections",
      title: "Papers",
      type: "Paper",
      file: "papers.html"

    }

  };

  /* INITIALIZATION */

  function initializePostLists() {

    const postLists =
      document.querySelectorAll(".post-list");

    postLists.forEach(initializePostList);

  }

  /* POST LIST */

  function initializePostList(postList) {

    if (postList.dataset.initialized === "true") {

      return;

    }

    const allItems = Array.from(
      postList.querySelectorAll(".post-list-item")
    );

    let items = allItems;

    const heading =
      postList.querySelector(".post-list-heading");

    const viewAll =
      postList.querySelector(".post-list-view-all");

    const pagination =
      postList.querySelector(".post-list-pagination");

    const previousButton =
      postList.querySelector(".post-list-prev");

    const nextButton =
      postList.querySelector(".post-list-next");

    if (
      allItems.length === 0 ||
      !heading ||
      !viewAll ||
      !pagination ||
      !previousButton ||
      !nextButton
    ) {

      return;

    }

    /* PARENT CATEGORY */

    const parentCategory =
      postList.dataset.category || "";

    const parentCategoryUrl =
      postList.dataset.categoryUrl ||
      viewAll.getAttribute("href");

    /* ACCESS SOURCE */

    const urlParams =
      new URLSearchParams(window.location.search);

    const requestedSource =
      (urlParams.get("from") || "")
        .trim()
        .toLowerCase();

    /* SUMMARY DEFAULT SOURCE */

    const isSummaryPost =
      parentCategory === "activity" &&
      allItems.some(function (item) {

        return (
          item.classList.contains("is-current") &&
          item.dataset.postType === "Summary"
        );

      });

    const accessSource =
      isSummaryPost && requestedSource !== "activity"
        ? "summary"
        : requestedSource;

    let activeSource = parentCategory;

    /* VALIDATE ACCESS SOURCE */

    const sourceSettings =
      Object.prototype.hasOwnProperty.call(
        categorySettings,
        accessSource
      )
        ? categorySettings[accessSource]
        : null;

    if (
      sourceSettings &&
      sourceSettings.parent === parentCategory
    ) {

      /* FILTER POSTS */

      const filteredItems =
        sourceSettings.type === null
          ? allItems
          : allItems.filter(function (item) {

              return (
                item.dataset.postType ===
                sourceSettings.type
              );

            });

      const containsCurrentPost =
        filteredItems.some(function (item) {

          return item.classList.contains("is-current");

        });

      if (
        filteredItems.length > 0 &&
        containsCurrentPost
      ) {

        items = filteredItems;

        activeSource = accessSource;

        /* UPDATE HEADING */

        heading.textContent =
          sourceSettings.title;

        postList.setAttribute(
          "aria-label",
          sourceSettings.title + " posts"
        );

        /* UPDATE VIEW ALL */

        const categoryUrl = new URL(
          parentCategoryUrl,
          window.location.href
        );

        const targetUrl = new URL(
          sourceSettings.file,
          categoryUrl
        );

        viewAll.setAttribute(
          "href",
          targetUrl.pathname
        );

      }

    }

    /* PRESERVE ACCESS SOURCE */

    if (
      parentCategory === "activity" ||
      parentCategory === "reflections"
    ) {

      items.forEach(function (item) {

        const link =
          item.querySelector(".post-list-title");

        if (!link) {

          return;

        }

        const postUrl = new URL(
          link.getAttribute("href"),
          window.location.href
        );

        postUrl.searchParams.set(
          "from",
          activeSource
        );

        link.setAttribute(
          "href",
          postUrl.pathname +
          postUrl.search +
          postUrl.hash
        );

      });

    }

    /* PAGE SIZE */

    const configuredPageSize =
      Number(postList.dataset.pageSize);

    const pageSize =
      Number.isInteger(configuredPageSize) &&
      configuredPageSize > 0
        ? configuredPageSize
        : 5;

    /* TOTAL PAGES */

    const totalPages =
      Math.ceil(items.length / pageSize);

    /* CURRENT POST */

    const currentPostIndex =
      items.findIndex(function (item) {

        return item.classList.contains("is-current");

      });

    /* CURRENT PAGE */

    let currentPage =
      currentPostIndex >= 0
        ? Math.floor(currentPostIndex / pageSize)
        : 0;

    /* RENDER PAGE */

    function renderPage() {

      currentPage = Math.max(
        0,
        Math.min(currentPage, totalPages - 1)
      );

      const startIndex =
        currentPage * pageSize;

      const endIndex =
        startIndex + pageSize;

      /* DISPLAY ITEMS */

      allItems.forEach(function (item) {

        item.hidden = true;

      });

      items.forEach(function (item, index) {

        item.hidden =
          index < startIndex ||
          index >= endIndex;

      });

      /* BUTTON STATE */

      previousButton.disabled =
        currentPage === 0;

      nextButton.disabled =
        currentPage >= totalPages - 1;

    }

    /* PREVIOUS PAGE */

    previousButton.addEventListener(
      "click",
      function () {

        if (currentPage > 0) {

          currentPage -= 1;

          renderPage();

        }

      }
    );

    /* NEXT PAGE */

    nextButton.addEventListener(
      "click",
      function () {

        if (currentPage < totalPages - 1) {

          currentPage += 1;

          renderPage();

        }

      }
    );

    /* FIRST RENDER */

    renderPage();

    pagination.hidden = false;

    postList.dataset.initialized = "true";

  }

  /* DOM READY */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializePostLists
    );

  } else {

    initializePostLists();

  }

})();
