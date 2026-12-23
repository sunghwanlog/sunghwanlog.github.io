
/* =========================
   POST LIST

   게시글 상세 페이지 하단
   공통 게시물 목록 이동 및 필터링 기능

   적용 대상

   - Photography
   - Daily
   - Activity
     └ Running / Hiking / Summary
   - Reflections
     └ Films / Books / Papers
   - Thoughts
   - Moments

   1. 하위 카테고리 설정
   2. 게시물 목록 초기화
   3. 접근 경로 확인
   4. 하위 카테고리 필터링
   5. 목록 제목 및 이동 주소 변경
   6. 게시물 이동 시 접근 경로 유지
   7. 페이지당 게시물 수 설정
   8. 전체 목록 페이지 수 계산
   9. 현재 게시물의 위치 확인
   10. 게시물 목록 표시
   11. 이전 및 다음 버튼 상태 관리
   12. 이전 및 다음 목록 이동
   13. 최초 목록 표시

   HTML 구조 : post-list.html
   디자인 설정 : post-list.css

   페이지당 게시물 수는
   post-list.html에서 관리

   접근 경로는 URL의 from 값을 사용

   예:
   ?from=activity
   ?from=running
   ?from=hiking
   ?from=summary

   접근 경로 정보가 없거나 올바르지 않으면
   일반 게시물은 상위 카테고리 전체를 표시
   Summary 보고서는 Summary 목록을 표시
========================= */



(function () {

  "use strict";



  /* =========================
     CATEGORY SETTINGS
     하위 카테고리 설정

     parent : 상위 카테고리
     title  : 목록에 표시할 이름
     type   : 게시물 Front Matter의 type 값
     file   : View all 이동 대상 파일

     type이 null이면
     상위 카테고리 전체 게시물을 표시

     Front Matter의 type 값은
     대소문자를 구분하므로 정확히 입력
  ========================= */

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



  /* =========================
     INITIALIZATION
     게시물 목록 초기화
  ========================= */

  function initializePostLists() {


    /* 현재 페이지에 존재하는
       모든 공통 게시물 목록 영역 선택
    */

    const postLists =
      document.querySelectorAll(".post-list");



    /* 게시물 목록이 여러 개 존재하더라도
       각각 독립적으로 작동하도록 초기화
    */

    postLists.forEach(initializePostList);

  }



  /* =========================
     POST LIST
     개별 게시물 목록 설정
  ========================= */

  function initializePostList(postList) {


    /* 이미 초기화된 목록의
       중복 실행 방지
    */

    if (postList.dataset.initialized === "true") {

      return;

    }



    /* 상위 카테고리의 전체 게시물 선택

       allItems :
       필터링 이전의 전체 게시물 배열

       items :
       실제 화면에 표시할 게시물 배열
    */

    const allItems = Array.from(
      postList.querySelectorAll(".post-list-item")
    );


    let items = allItems;



    /* 목록 상단의 카테고리 이름 */

    const heading =
      postList.querySelector(".post-list-heading");



    /* 전체 게시물 보기 링크 */

    const viewAll =
      postList.querySelector(".post-list-view-all");



    /* 이전 및 다음 목록 이동 영역 */

    const pagination =
      postList.querySelector(".post-list-pagination");



    /* 이전 목록 이동 버튼 */

    const previousButton =
      postList.querySelector(".post-list-prev");



    /* 다음 목록 이동 버튼 */

    const nextButton =
      postList.querySelector(".post-list-next");



    /* 게시물 또는 필수 요소가 존재하지 않으면
       목록 초기화를 실행하지 않음
    */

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



    /* =========================
       PARENT CATEGORY
       현재 게시물의 상위 카테고리

       post-list.html에서 전달한
       data-category 값을 사용

       예:
       photography
       daily
       activity
       reflections
       thoughts
       moments
    ========================= */

    const parentCategory =
      postList.dataset.category || "";



    /* 상위 카테고리의 기본 이동 주소

       예:
       /activity.html
       /reflections.html

       Jekyll의 relative_url이 적용된
       주소를 사용하여 baseurl 환경에서도
       올바른 이동 경로를 생성
    */

    const parentCategoryUrl =
      postList.dataset.categoryUrl ||
      viewAll.getAttribute("href");



    /* =========================
       ACCESS SOURCE
       게시물 접근 경로 확인

       현재 페이지 URL에서
       from 매개변수의 값을 가져옴

       예:
       /게시물주소?from=running

       from 값 : running

       접근 경로 정보가 없는 경우
       빈 문자열을 사용
    ========================= */

    const urlParams =
      new URLSearchParams(window.location.search);


    const requestedSource =
      (urlParams.get("from") || "")
        .trim()
        .toLowerCase();



    /* =========================
       SUMMARY DEFAULT SOURCE
       보고서 상세 페이지의 기본 탐색 범위

       현재 게시물의 type이 Summary인 경우

       from=activity : Activity 전체 목록 유지
       from=summary  : Summary 보고서만 표시
       직접 접속 및 잘못된 접근 경로 : Summary 표시

       일반 Running, Hiking, Reflections 등의
       기존 접근 경로 처리 방식은 그대로 유지
    ========================= */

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



    /* 실제 목록 탐색에 사용할 카테고리

       기본값은 현재 게시물의 상위 카테고리

       올바른 하위 카테고리 접근 경로가
       확인된 경우에만 해당 값으로 변경
       Summary는 위에서 기본 접근 경로를 설정
    */

    let activeSource = parentCategory;



    /* =========================
       VALIDATE ACCESS SOURCE
       접근 경로 유효성 확인

       categorySettings에 등록된
       접근 경로만 허용

       현재 게시물의 상위 카테고리와
       접근 경로의 상위 카테고리가
       일치하는지도 함께 확인

       예:
       Activity 게시물 + from=running
       → 허용

       Activity 게시물 + from=books
       → 허용하지 않음
    ========================= */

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


      /* =========================
         FILTER POSTS
         하위 카테고리별 게시물 필터링

         post-list.html에서 전달한
         data-post-type 값을 사용

         Running → Running 게시물만
         Hiking  → Hiking 게시물만
         Summary → Summary 보고서만
         Films   → Film 게시물만
         Books   → Book 게시물만
         Papers  → Paper 게시물만

         상위 카테고리인 경우
         전체 게시물을 그대로 사용
      ========================= */

      const filteredItems =
        sourceSettings.type === null
          ? allItems
          : allItems.filter(function (item) {

              return (
                item.dataset.postType ===
                sourceSettings.type
              );

            });



      /* 필터링된 목록에 현재 게시물이
         포함되어 있는지 확인

         잘못된 접근 경로가 입력되어
         현재 게시물이 목록에서 제외되는
         상황을 방지

         예:
         Hiking 게시물 + from=running

         위와 같은 경우에는
         Activity 전체 목록을 유지
      */

      const containsCurrentPost =
        filteredItems.some(function (item) {

          return item.classList.contains("is-current");

        });



      /* 유효한 게시물 목록인 경우에만
         하위 카테고리 필터링 적용
      */

      if (
        filteredItems.length > 0 &&
        containsCurrentPost
      ) {


        items = filteredItems;


        activeSource = accessSource;



        /* =========================
           UPDATE HEADING
           목록 카테고리 이름 변경

           Activity → Running, Hiking 또는 Summary

           Reflections → Films, Books 또는 Papers

           글씨 크기, 굵기, 색상 등은
           post-list.css에서 그대로 관리
        ========================= */

        heading.textContent =
          sourceSettings.title;



        /* 스크린 리더용 목록 이름 변경 */

        postList.setAttribute(
          "aria-label",
          sourceSettings.title + " posts"
        );



        /* =========================
           UPDATE VIEW ALL
           전체 게시물 보기 이동 주소 변경

           상위 카테고리 주소를 기준으로
           해당 하위 카테고리의 주소 생성

           예:
           /activity.html → /running.html

           /reflections.html → /books.html

           URL 객체를 사용하여
           Jekyll의 baseurl 경로를 유지
        ========================= */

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



    /* =========================
       PRESERVE ACCESS SOURCE
       게시물 이동 시 접근 경로 유지

       Activity 및 Reflections에서만 적용

       예:
       Running 목록에서 다른 게시물을 클릭하면
       해당 게시물 주소에 ?from=running 추가
       Summary 목록에서도 ?from=summary 유지

       따라서 다른 게시물을 읽더라도
       Running 목록이 계속 유지됨

       상위 카테고리에서 접근한 경우에도
       해당 상위 카테고리 정보를 유지

       Photography, Daily, Thoughts, Moments의
       기존 게시물 주소는 변경하지 않음
    ========================= */

    if (
      parentCategory === "activity" ||
      parentCategory === "reflections"
    ) {


      items.forEach(function (item) {


        /* 개별 게시물 제목 링크 선택 */

        const link =
          item.querySelector(".post-list-title");



        if (!link) {

          return;

        }



        /* 기존 게시물 주소 가져오기 */

        const postUrl = new URL(
          link.getAttribute("href"),
          window.location.href
        );



        /* 기존 URL 매개변수를 유지하면서
           from 값만 추가하거나 변경
        */

        postUrl.searchParams.set(
          "from",
          activeSource
        );



        /* 접근 경로가 추가된 주소 적용 */

        link.setAttribute(
          "href",
          postUrl.pathname +
          postUrl.search +
          postUrl.hash
        );

      });

    }



    /* =========================
       PAGE SIZE
       페이지당 게시물 수 설정

       post-list.html의
       data-page-size 값을 사용

       기본값 : 5개

       게시물 수를 변경하려면
       post-list.html의 posts_per_page 수정

       설정값이 없거나 올바르지 않은 경우
       기본값인 5개 사용
    ========================= */

    const configuredPageSize =
      Number(postList.dataset.pageSize);


    const pageSize =
      Number.isInteger(configuredPageSize) &&
      configuredPageSize > 0
        ? configuredPageSize
        : 5;



    /* =========================
       TOTAL PAGES
       전체 목록 페이지 수 계산

       필터링이 완료된 게시물 수를 기준으로
       전체 목록 페이지 수를 계산

       Math.ceil()을 사용하여
       소수점 이하의 값을 올림

       페이지당 5개 기준:

       게시물  5개 : 1페이지
       게시물  6개 : 2페이지
       게시물 10개 : 2페이지
       게시물 13개 : 3페이지
    ========================= */

    const totalPages =
      Math.ceil(items.length / pageSize);



    /* =========================
       CURRENT POST
       현재 읽고 있는 게시물의 위치 확인

       post-list.html에서 부여한
       is-current 클래스를 기준으로 검색

       필터링이 완료된 배열에서
       현재 게시물의 위치를 확인

       배열의 위치는 0부터 시작

       예:

       첫 번째 게시물 : 0
       두 번째 게시물 : 1
       세 번째 게시물 : 2
    ========================= */

    const currentPostIndex =
      items.findIndex(function (item) {

        return item.classList.contains("is-current");

      });



    /* =========================
       CURRENT PAGE
       최초 표시할 목록 페이지 설정

       현재 읽고 있는 게시물이 포함된
       목록 페이지부터 표시

       목록 페이지 번호는 0부터 시작

       0 : 첫 번째 목록
       1 : 두 번째 목록
       2 : 세 번째 목록

       현재 게시물을 찾지 못하면
       첫 번째 목록부터 표시
    ========================= */

    let currentPage =
      currentPostIndex >= 0
        ? Math.floor(currentPostIndex / pageSize)
        : 0;



    /* =========================
       RENDER PAGE
       현재 목록 페이지 표시
    ========================= */

    function renderPage() {


      /* 현재 페이지 번호가
         유효한 범위를 벗어나지 않도록 제한

         최소값 : 0
         최대값 : 전체 페이지 수 - 1
      */

      currentPage = Math.max(
        0,
        Math.min(currentPage, totalPages - 1)
      );



      /* 현재 목록의 첫 번째 게시물 위치 */

      const startIndex =
        currentPage * pageSize;



      /* 현재 목록의 마지막 범위

         endIndex에 해당하는 게시물은
         현재 목록에 포함하지 않음
      */

      const endIndex =
        startIndex + pageSize;



      /* =========================
         DISPLAY ITEMS
         현재 목록에 해당하는 게시물만 표시

         1. 전체 게시물을 먼저 숨김 처리

         2. 필터링된 게시물 중에서
            현재 목록 범위에 해당하는
            게시물만 다시 표시

         이 방식으로 다른 하위 카테고리의
         게시물이 화면에 나타나는 것을 방지
      ========================= */


      /* 전체 게시물 숨김 */

      allItems.forEach(function (item) {

        item.hidden = true;

      });



      /* 현재 목록 범위에 해당하는 게시물 표시

         hidden 속성의 실제 화면 표시는
         post-list.css에서 관리
      */

      items.forEach(function (item, index) {

        item.hidden =
          index < startIndex ||
          index >= endIndex;

      });



      /* =========================
         BUTTON STATE
         이전 및 다음 버튼 상태 관리
      ========================= */


      /* 첫 번째 목록에서는
         이전 목록 이동 버튼 비활성화
      */

      previousButton.disabled =
        currentPage === 0;



      /* 마지막 목록에서는
         다음 목록 이동 버튼 비활성화
      */

      nextButton.disabled =
        currentPage >= totalPages - 1;

    }



    /* =========================
       PREVIOUS PAGE
       이전 목록 이동

       현재 목록보다 더 최근에 작성된
       게시물 목록으로 이동

       현재 선택된 카테고리 범위 유지
    ========================= */

    previousButton.addEventListener(
      "click",
      function () {


        /* 첫 번째 목록이 아닌 경우에만 이동 */

        if (currentPage > 0) {


          /* 현재 목록 페이지 번호를 1 감소 */

          currentPage -= 1;



          /* 변경된 목록 페이지 표시 */

          renderPage();

        }

      }
    );



    /* =========================
       NEXT PAGE
       다음 목록 이동

       현재 목록보다 더 오래전에 작성된
       게시물 목록으로 이동

       현재 선택된 카테고리 범위 유지
    ========================= */

    nextButton.addEventListener(
      "click",
      function () {


        /* 마지막 목록이 아닌 경우에만 이동 */

        if (currentPage < totalPages - 1) {


          /* 현재 목록 페이지 번호를 1 증가 */

          currentPage += 1;



          /* 변경된 목록 페이지 표시 */

          renderPage();

        }

      }
    );



    /* =========================
       FIRST RENDER
       최초 게시물 목록 표시
    ========================= */


    /* 현재 게시물이 포함된 목록 표시 */

    renderPage();



    /* JavaScript 초기화가 완료되면
       이전 및 다음 목록 이동 버튼 표시

       필터링된 게시물이 한 페이지 분량
       이하인 경우 두 버튼 모두
       비활성화된 상태로 표시
    */

    pagination.hidden = false;



    /* 초기화 완료 상태 저장

       동일한 목록이 중복 초기화되는 것을 방지
    */

    postList.dataset.initialized = "true";

  }



  /* =========================
     DOM READY
     HTML 문서 로딩 완료 후 실행

     HTML 문서가 아직 로딩 중이면
     DOMContentLoaded 이벤트를 기다림

     이미 로딩이 완료된 경우
     게시물 목록을 즉시 초기화
  ========================= */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializePostLists
    );

  } else {

    initializePostLists();

  }


})();
