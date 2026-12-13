
/* =========================
   POST LIST

   게시글 상세 페이지 하단
   공통 게시물 목록 이동 기능

   적용 대상

   - Photography
   - Daily
   - Activity
   - Reflections
   - Thoughts
   - Moments

   1. 게시물 목록 초기화
   2. 페이지당 게시물 수 설정
   3. 전체 목록 페이지 수 계산
   4. 현재 게시물의 위치 확인
   5. 게시물 목록 표시
   6. 이전 및 다음 버튼 상태 관리
   7. 이전 및 다음 목록 이동
   8. 최초 목록 표시

   HTML 구조 : post-list.html
   디자인 설정 : post-list.css

   페이지당 게시물 수는
   post-list.html에서 관리
========================= */



(function () {

  "use strict";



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



    /* 게시물 목록의 개별 항목 선택 */

    const items = Array.from(
      postList.querySelectorAll(".post-list-item")
    );



    /* 이전 및 다음 목록 이동 영역 */

    const pagination =
      postList.querySelector(".post-list-pagination");



    /* 이전 목록 이동 버튼 */

    const previousButton =
      postList.querySelector(".post-list-prev");



    /* 다음 목록 이동 버튼 */

    const nextButton =
      postList.querySelector(".post-list-next");



    /* 게시물 또는 필수 버튼이 존재하지 않으면
       목록 이동 기능을 실행하지 않음
    */

    if (
      items.length === 0 ||
      !pagination ||
      !previousButton ||
      !nextButton
    ) {

      return;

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

       Math.ceil()을 사용하여
       소수점 이하의 값을 올림

       예:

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
      ========================= */

      items.forEach(function (item, index) {


        /* 현재 목록 범위에 포함되면 표시하고
           범위를 벗어나면 숨김 처리

           hidden 속성의 실제 화면 표시는
           post-list.css에서 관리
        */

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

       게시물이 한 페이지 분량 이하인 경우
       두 버튼 모두 비활성화된 상태로 표시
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
