/* =========================
   HOME VIDEO

   Recent Stories GPS 영상 정지 화면

   Running 및 Hiking 공통 적용

   동영상을 재생하지 않고
   전체 재생 시간의 50% 지점 표시

   영상 로딩 실패 시
   기존 대표 이미지 또는 대체 배경 유지
========================= */


(function () {

  "use strict";


  /* =========================
     FRAME POSITION
     대표 프레임 위치 설정

     0.00 : 시작 지점
     0.25 : 25% 지점
     0.50 : 중간 지점
     0.75 : 75% 지점

     현재 50% 지점 적용
  ========================= */

  const framePosition = 0.5;



  /* =========================
     SELECT VIDEOS
     홈페이지 GPS 동영상 선택
  ========================= */

  document.querySelectorAll(
    ".home-video-preview"
  ).forEach(function (video) {

    const frame = video.closest(
      ".card-video-frame"
    );

    if (!frame) return;



    /* =========================
       PLAYBACK SETTINGS
       동영상 기본 설정
    ========================= */

    /* 자동 재생 방지 */

    video.autoplay = false;


    /* 반복 재생 방지 */

    video.loop = false;


    /* 음소거 */

    video.muted = true;


    /* 재생 컨트롤 숨김 */

    video.controls = false;


    /* 동영상 정지 */

    video.pause();



    /* =========================
       SELECT FRAME
       대표 프레임 선택
    ========================= */

    let target = null;


    function selectFrame() {

      if (target !== null) return;

      if (
        !Number.isFinite(video.duration) ||
        video.duration <= 0
      ) return;


      /* 전체 재생 시간의 50% 지점 계산 */

      target = video.duration * framePosition;


      /* 지정된 재생 위치로 이동 */

      try {

        video.currentTime = target;

      } catch (error) {

        target = null;

      }

    }



    /* =========================
       SHOW FRAME
       선택된 프레임 표시
    ========================= */

    function showFrame() {

      if (
        target === null ||
        video.seeking ||
        video.readyState < 2
      ) return;


      /* 목표 재생 위치 도달 여부 확인

         허용 오차 : 0.1초
      */

      if (
        Math.abs(video.currentTime - target) > 0.1
      ) return;


      /* 동영상을 재생하지 않고 정지 상태 유지 */

      video.pause();


      /* 프레임 로딩 완료 후 화면에 표시 */

      frame.classList.add("is-ready");

    }



    /* =========================
       VIDEO EVENTS
       동영상 로딩 상태 확인
    ========================= */

    video.addEventListener(
      "loadedmetadata",
      selectFrame
    );

    video.addEventListener(
      "seeked",
      showFrame
    );

    video.addEventListener(
      "loadeddata",
      showFrame
    );

    video.addEventListener(
      "canplay",
      showFrame
    );



    /* =========================
       ERROR HANDLING
       영상 로딩 실패 처리

       기존 대표 이미지 또는
       대체 배경 유지
    ========================= */

    video.addEventListener(
      "error",
      function () {

        frame.classList.remove("is-ready");

      }
    );



    /* 스크립트 실행 전에
       영상 정보가 로딩된 경우 처리 */

    if (video.readyState >= 1) {

      selectFrame();

      showFrame();

    }

  });


})();
