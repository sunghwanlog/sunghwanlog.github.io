/* =========================
   ACTIVITY VIDEO

   러닝 및 하이킹 목록 GPS 동영상 미리보기

   적용 페이지

   1. Running
   2. Hiking
   3. Activity

   [PC 재생 방식]

   기본 상태 : 정지 화면
   마우스 진입 : 동영상 한 번 재생
   재생 완료 : 마지막 프레임에서 정지
   마우스 유지 : 마지막 프레임 유지
   마우스 이탈 : 정지 및 처음으로 복귀
   마우스 재진입 : 처음부터 다시 재생

   [모바일 재생 방식]

   목록에서는 동영상 자동 재생하지 않음
   게시글 터치 시 기존 상세 페이지로 이동

   [기타 설정]

   동영상 반복 재생 방지
   동영상 음소거 유지
   브라우저 탭 전환 시 재생 중지
   기존 게시글 클릭 기능 유지

   상세 페이지의 GPS 동영상에는 적용하지 않음
========================= */


(function () {

  "use strict";


  /* =========================
     SELECT VIDEOS
     목록 페이지의 GPS 동영상 선택

     activity-preview-video 클래스가
     적용된 동영상만 제어

     상세 페이지의 gps-video 클래스에는
     영향을 주지 않음
  ========================= */

  const videos = document.querySelectorAll(
    ".activity-preview-video"
  );


  /* 동영상이 없는 페이지에서는 실행 종료 */

  if (videos.length === 0) {
    return;
  }



  /* =========================
     DEVICE CHECK
     마우스 오버 지원 여부 확인

     any-hover: hover
     : 마우스 오버를 지원하는 입력 장치

     any-pointer: fine
     : 마우스처럼 정밀한 입력 장치

     일반적인 터치 전용 모바일에서는
     마우스 오버 재생을 실행하지 않음
  ========================= */

  const hoverDevice = window.matchMedia(
    "(any-hover: hover) and (any-pointer: fine)"
  );



  /* =========================
     STOP VIDEO
     동영상 정지 및 초기화

     마우스 이탈, 입력 취소 및
     브라우저 탭 전환 시 실행

     정상적으로 재생이 완료된 경우에는
     실행하지 않으므로 마지막 프레임 유지
  ========================= */

  function stopVideo(video) {

    /* 현재 재생 중인 동영상 정지 */

    video.pause();


    /* 재생 위치를 처음으로 이동

       0 : 동영상 시작 위치

       동영상 정보가 로딩된 경우에만 실행
    */

    if (video.readyState >= 1) {

      video.currentTime = 0;

    }

  }



  /* =========================
     VIDEO INITIALIZATION
     개별 GPS 동영상 초기 설정
  ========================= */

  videos.forEach(function (video) {


    /* =========================
       PLAYBACK SETTINGS
       기본 재생 설정
    ========================= */


    /* 자동 재생 방지 */

    video.autoplay = false;


    /* 동영상 음소거 */

    video.muted = true;


    /* 반복 재생 설정

       true  : 동영상 무한 반복 재생
       false : 동영상 한 번만 재생

       현재 false 적용

       재생이 완료되면 처음으로 돌아가지 않고
       마지막 프레임에서 정지
    */

    video.loop = false;


    /* 모바일 전체 화면 전환 방지 */

    video.playsInline = true;


    /* 재생 컨트롤 숨김 */

    video.controls = false;


    /* 초기 동영상 로딩 최소화 */

    video.preload = "metadata";


    /* 기본 상태에서는 재생하지 않음 */

    stopVideo(video);



    /* =========================
       HOVER STATE
       마우스 진입 상태 관리
    ========================= */

    let isHovering = false;



    /* =========================
       POINTER ENTER
       마우스가 동영상 영역에 진입
    ========================= */

    video.addEventListener(
      "pointerenter",
      function (event) {


        /* 마우스 입력만 허용

           모바일 터치 입력으로 인한
           의도하지 않은 재생 방지
        */

        if (
          !hoverDevice.matches ||
          event.pointerType !== "mouse" ||
          document.hidden
        ) {

          return;

        }


        isHovering = true;


        /* 다른 동영상이 재생 중이면 정지

           여러 동영상이 동시에 재생되는
           상황을 방지
        */

        videos.forEach(function (otherVideo) {

          if (otherVideo !== video) {

            stopVideo(otherVideo);

          }

        });


        /* 음소거 상태 유지 */

        video.muted = true;


        /* 동영상 한 번 재생

           반복 재생이 비활성화되어 있으므로
           재생 완료 시 마지막 프레임에서 정지

           마우스가 영상 영역에 머물러 있어도
           동영상을 다시 재생하지 않음
        */

        const playPromise = video.play();


        /* 브라우저 재생 정책 및
           비동기 재생 요청 처리
        */

        if (playPromise !== undefined) {

          playPromise

            .then(function () {

              /* 재생 준비 중 마우스가 벗어나거나
                 브라우저 탭이 전환된 경우 정지
              */

              if (!isHovering || document.hidden) {

                stopVideo(video);

              }

            })

            .catch(function () {

              /* 브라우저에서 재생을 제한하거나
                 재생 요청이 취소된 경우

                 페이지 오류 없이 정지 상태 유지
              */

            });

        }

      }
    );



    /* =========================
       POINTER LEAVE
       마우스가 동영상 영역에서 벗어남

       재생 중이거나 마지막 프레임에서
       정지된 동영상을 처음으로 초기화

       다음 마우스 진입 시 처음부터 재생
    ========================= */

    video.addEventListener(
      "pointerleave",
      function () {

        isHovering = false;

        /* 동영상 정지 및 첫 프레임으로 복귀 */

        stopVideo(video);

      }
    );



    /* =========================
       POINTER CANCEL
       입력 동작이 취소된 경우
    ========================= */

    video.addEventListener(
      "pointercancel",
      function () {

        isHovering = false;

        stopVideo(video);

      }
    );



    /* =========================
       PAGE VISIBILITY
       브라우저 탭 전환 감지

       다른 탭으로 이동하거나
       페이지가 숨겨지면 동영상 정지
       및 첫 프레임으로 초기화
    ========================= */

    document.addEventListener(
      "visibilitychange",
      function () {

        if (document.hidden) {

          isHovering = false;

          stopVideo(video);

        }

      }
    );


  });


})();
