# 달등지기 1.3 Android 빌드

이 폴더는 내려받은 APK를 사용하는 사람에게는 필요하지 않다. 실행 코드는 Android WebView와 단일 HTML의 조합이다. 외부 서버를 호출하는 권한은 없으며 진동만 요청한다. 앱 내 계산에는 브라우저판과 동일한 전투 코드가 들어간다.

패키지는 `kr.daldeung.watch`, 버전 코드는 3이다. 백그라운드 전환은 `lanternPause`를 호출한다. 저장한 1인 전투는 앱의 WebView 저장 공간에만 남는다. 앱 데이터 삭제, 제거 후 재설치 또는 저장 공간 차단 시에는 복원되지 않는다.

## 빌드 환경

Windows에서 Node.js와 아래 파일을 프로젝트의 `output/toolchain` 아래에 둔다. 경로는 [빌드 명령](build.cjs)에 모여 있다. 실행 중인 Java 설치나 Windows 시스템 설정을 바꾸지 않는다.

| 파일 | 검증한 배포본 |
| --- | --- |
| jdk-17.0.21.1+2/bin | [Temurin OpenJDK 17 Windows x64](https://github.com/adoptium/temurin17-binaries/releases/tag/jdk-17.0.21.1%2B2) 압축을 푼 위치. 해당 폴더가 없다면 JAVA_HOME을 쓴다. |
| platform.jar | [AOSP의 Android API 35 공개 스텁](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/heads/main/35/public/android.jar) |
| aapt2.exe | [Android Maven의 AAPT2 8.10.1](https://dl.google.com/dl/android/maven2/com/android/tools/build/aapt2/8.10.1-12782657/aapt2-8.10.1-12782657-windows.jar)에서 압축 해제 |
| r8.jar | [D8 포함 R8 8.10.21](https://dl.google.com/dl/android/maven2/com/android/tools/r8/8.10.21/r8-8.10.21.jar) |
| signer.jar | [apksig 8.10.1](https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/8.10.1/apksig-8.10.1.jar) |

빌드 시스템에는 [AAPT2](https://developer.android.com/tools/aapt2), [D8](https://developer.android.com/tools/d8)과 apksig를 사용했다. 실행부는 [Android 로컬 콘텐츠 로드 방식](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content)을 참고해 파일 시스템 접근과 외부 네트워크 로드를 차단하고 앱 내부에서만 쓰는 기본 주소로 HTML을 불러온다.

## 다시 만들기

1. 프로젝트 최상위에서 `node heroes.cjs`로 변경된 기술표와 조합·중간 보스 안내를 만든다.
2. `node android/build.cjs`로 단일 HTML, 리소스, DEX, APK를 생성한다. APK 서명 v2·v3와 인증서 일치, 리소스 정렬, HTML과 DEX의 내용 일치를 검사한다.
3. Playwright와 JSZip을 사용할 수 있는 Node.js 환경에서 `node tests/offline.cjs`로 앱 내용과 오프라인 웹 실행을 검증한다. 이어서 `node release.cjs`로 검색 수첩과 실행용 ZIP을 만든다. 빌드 환경에는 마크다운 변환용 `marked`가 필요하다. 수첩만 다시 만들 때는 `node guide.cjs`를 실행한다. 결과물 `guide.html`은 단일 파일로 사용할 수 있다.
4. `node tests/bundle.cjs`로 풀어 놓은 서버판과 단일 HTML을 각각 확인한다. `node tests/transfer.cjs output/verify`는 외부 포트를 열지 않고 예시 주소로 전송 화면을 시험한다.
5. `node tests/checkpoint.cjs`는 영웅별 정규전과 저장 복원본을 비교한다. `node tests/resume.cjs`와 `node tests/edges.cjs`는 기본적으로 로컬 4173번 서버에 접속한다. URL 다음 인자에 `--webkit`을 추가하면 WebKit도 검사한다.
6. `node tests/crowd.cjs`는 단일 HTML을 Chromium에서 열어 844×390, 화면 배율 2, CPU 속도 1/4, 일반 적 200마리로 기본 화질과 절전 모드를 비교한다. 연습 모드에 배치해 포위 종료 규칙을 제외한다. 드래그 12회, 전술기와 궁극기의 동시 조준, 연계 두 번을 확인한다. 측정 결과는 `output/crowd.json`에 쓴다.
7. `node tests/guide.cjs`로 수첩의 22명과 기술, 조작·조합 검색, 표 가로 넘침, 외부 요청 여부를 확인한다. `node tests/guide.cjs output/verify/guide.html --webkit`은 압축을 푼 수첩을 WebKit에서 시험한다.
8. `node tests/clarity.cjs`로 8명이 동시에 연계할 때 각 플레이어에게 자신의 알림과 팀 경고가 표시되는지 검사한다. 테스트 서버 주소 뒤에 `--webkit`을 추가해 엔진을 바꿀 수 있다.

9. `node tests/touch-run.cjs`는 영웅 선택부터 승리, 무한 수비, 저장·복원까지 실제 브라우저 터치 이벤트로 플레이한다. URL 뒤에 `--coop` 또는 `--eight`를 넣으면 2인 또는 8인으로 실시간 완주를 확인한다. 1인용에서는 터치 사이에 시간을 빠르게 진행한다.
10. `node tests/preview.cjs`는 압축에서 꺼낸 1인 HTML로 월식문 돌파를 녹화한다. Playwright의 Chromium과 H.264·AAC 인코더를 지원하는 FFmpeg가 필요하다. FFmpeg 실행 파일의 경로는 `FFMPEG`로 지정하거나 `output/toolchain/ffmpeg.exe`를 쓴다. 결과는 `output/preview.mp4`다. 녹화 중에만 터치 지점을 원으로 표시하고 브라우저 전체화면 전환을 끈다. 앱이나 배포본의 파일은 변경하지 않는다.

테스트용 서명은 첫 빌드에서 생성하며 개인키는 `output/local-key`에만 남는다. 비밀번호는 현재 Windows 사용자에 연결된 DPAPI로 보관한다. 이 폴더는 버전 관리와 배포 ZIP에 들어가지 않는다. 같은 설치판에 업데이트하려면 같은 서명키를 유지해야 한다. 스토어 등록용 빌드는 별도 작업이다.

오프라인 시험은 APK에서 꺼낸 HTML을 브라우저 엔진으로 실행한다. 실제 기기의 앱 설치, Android System WebView 버전별 렌더링, 진동, 화면 회전·발열·배터리 측정은 이 시험에 포함되지 않는다.
