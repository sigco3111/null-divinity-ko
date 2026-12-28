[![NULL//DIVINITY · 부서진 도시와 블랙홀을 향해 뻗은 두 기계 손](media/cover.jpg)](https://sigco3111.github.io/null-divinity-ko/)

# NULL//DIVINITY — 한국어판

**[브라우저에서 바로 플레이](https://sigco3111.github.io/null-divinity-ko/)** · [원작 저장소](https://github.com/Drewpatel724/null-divinity) · [English README](README.en.md)

> 비공식 한국어판입니다. 원작 **NULL//DIVINITY** by [Drewpatel724](https://github.com/Drewpatel724/null-divinity) (MIT License) 를 한국어로 옮겼습니다. 원작자 요청이 있으면 비공개로 전환합니다.

손목시계는 **7,429** 를 가리킨다. 이 우주를 파괴한 횟수다. 그런데 나중에, 똑같은 숫자가 아직 구할 수 있는 가족의 수를 센다.

시간을 멈춰도 계속 움직이는 것들에 대한 1인칭 게임이다. 매달린 도시 베스퍼 아래를 날고, 부서지는 배를 붙잡고, 궤도를 벗어난 행성을 되돌려 놓는다. 가장 좋아하는 순간은 훨씬 작다. 펠라고스의 예인선을 찾아 유리에 리듬을 두드려 보라. 기술자의 등불이 켜진다.

## 첫 비행

하드웨어 가속과 WebGL 2를 지원하는 브라우저가 필요합니다. 시계 소리와 날아오는 사격은 헤드폰이 잘 들립니다. 밝은 섬광, 회전하는 구조물, 빠른 이동이 있으니 주의하세요. 계정이나 설치 없이 바로 실행됩니다.

1. **클릭해서 깨어납니다.** **G** 를 누르고 있으면 목표로 비행합니다. 별의 씨앗 근처에서 놓고, 흡수 안내가 뜨면 **E** 를 누릅니다.
2. **1** 을 눌러 과거로 들어갑니다. 도시가 바뀌는 동안 같은 지점을 계속 보세요. 다시 **G** 를 누르고 회로에서 **E** 를 누릅니다. 다섯 개의 피난처가 켜지고, 다른 시대의 보호막 하나가 꺼집니다.
3. **조타륜**에서 과거의 거울 케이블을 끊습니다. **2** 로 현재에 돌아와 거울을 받아냅니다. 도크의 움직임에 맞춘 뒤 놓으세요.
4. **돌아가 보기.** 시간이 흐르는 동안 **I** 를 누르고 있으면 시계가 올라옵니다. **F** 를 누르면 금빛 바늘이 멈추고, 슈트의 손은 계속 움직입니다.

![깨어나기 화면](media/ko-entry.jpg)

## 화면

| 비행 중 HUD | 비행 조작 안내 |
| --- | --- |
| [![한국어 HUD로 비행하는 화면](media/ko-play.jpg)](media/ko-play.jpg) | [![한국어 비행 조작 안내](media/ko-guide.jpg)](media/ko-guide.jpg) |
| **항해 중** | **목표 추적과 거리 표시** |
| [![항해 구간 비행](media/ko-voyage.jpg)](media/ko-voyage.jpg) | [![거리와 목표 안내](media/ko-play.jpg)](media/ko-play.jpg) |

## 열다섯 챕터, 여섯 번의 항해

| 장소 | 하는 일 | 규칙이 있는 곳 |
| --- | --- | --- |
| 조수의 피난처 | 도시를 돌려, 테두리에 사는 사람들이 다시 자기 무게를 느끼게 합니다. | [회전 좌표계](src/voyage/pelagos/frame.ts) |
| 텅 빈 성인 | 돌아오는 음파를 붙잡아 배의 벽에 있는 신경을 튕깁니다. | [반사 파동](src/voyage/pellicle/frame.ts) |
| 엑소더스 | 불기둥 주위로 2,048척의 소형선을 나누고, 아스테르 한 척의 잔해를 되감습니다. | [함대](src/voyage/shoal/fleet.ts) |
| 한 방울 속의 세계 | 이오네를 예인했다 놓고, 궤도의 정점 근처에서 점화합니다. | [궤도 해석](src/voyage/vespers/kepler.ts) |
| 팰림프세스트 | 두 갈래로 날아, 앞선 비행의 메아리가 교차하는 순간을 붙잡습니다. | [기록된 동작](src/voyage/parallax/track.ts) |
| 광자의 바다 | 두 시계를 2.34초 벌리고, 소형선에서 늦게 도착한 상을 조준합니다. | [시계와 신호 지연](src/voyage/umbra/gravity.ts) |

챕터는 과거·현재·미래 세 시대를 오가며 진행됩니다. 진행 상황은 같은 브라우저에 저장되고, **P** 메뉴에서 챕터 입구로 돌아갈 수 있습니다.

## 조작

| 동작 | 키보드와 마우스 |
| --- | --- |
| 시점, 비행, 고도 | 마우스 또는 방향키 · WASD · Space 상승 · C 또는 Ctrl 하강 |
| 추진, 추적, 활공 | Shift · G 길게 · B 길게, J 또는 N 으로 구르기 |
| 발사, 반사 | 좌클릭 또는 Z 발사 · 우클릭 또는 X 로 볼트 요격 |
| 물질 다루기 | 우클릭 또는 X 길게로 집고, 놓아서 던지기 · E 로 사용·흡수 |
| 시대 바꾸기(씨앗 이후) | Q 순환 · 1 과거 · 2 현재 · 3 미래 |
| 국소 시간 | F 정지 · R 길게로 역행 · T 길게로 가속 |
| 시계, HUD 숨기기, 안내 | I 길게 · V · P 또는 H |

터치 조작, 일반 게임패드, WebXR 컨트롤러 경로가 포함되어 있습니다. 헤드셋 모드는 보안 세션과 해당 하드웨어가 필요하며, 실제 헤드셋 성능은 검증하지 않았습니다(원작 고지와 동일). **P** 메뉴에서 챕터 북마크, 동작 줄이기, 렌더링 품질, 오디오를 설정합니다.

## 로컬에서 실행

Node.js 와 npm 이 필요합니다. 원작과 같은 빌드 절차입니다.

```sh
npm ci
npm test
npm run build
npm start
```

[http://localhost:3000](http://localhost:3000) 을 엽니다. 빌드 결과는 `dist/` 에 생성되며, `NULL-DIVINITY.html` 단일 파일로도 오프라인 실행할 수 있습니다.

## 구조

1. **입력과 시간** · [조작](src/input.ts)이 [비행 스텝](src/flight.ts)으로 이어집니다. 슈트는 최대 10ms 단위로 진행되고, 두 번째 시계는 거꾸로 돌 수 있습니다. [기록](src/history.ts)이 되돌릴 수 있는 객체를 제한적으로 보관하며, 완료한 목표는 되감아도 유지됩니다.
2. **공간과 결과** · [게임](src/game.ts)이 본편 경로를 소유합니다. [교차](src/voyage/crossing.ts)가 좌표계와 규칙이 다른 항해로 제어를 넘깁니다. [접촉](src/contact.ts)과 [투사체 궤적](src/trajectory.ts)은 별도의 충돌 표현을 써서, 컬링된 판이 사격을 막을 수 있습니다.
3. **그리기** · [Three.js 와 WebGL 2](src/view.ts)가 선택된 시대를 렌더링합니다. 균열 중에는 같은 위치의 두 시점이 [움직이는 이음새](src/shaders/fracture.frag)에서 만납니다. [품질 제어기](src/resolution.ts)가 해상도와 형상을 따로 조정합니다.
4. **소리와 촉각** · [믹서](src/audio.ts)가 헬멧 기준으로 큐를 배치합니다. 두 [시계 기구](src/chronometry.ts)가 서로 다른 속도로 째깍일 수 있고, [헤드셋 경로](src/headset.ts)는 양안에 하나의 시뮬레이션을 공유합니다.

## 한국어판에 대해

- **번역 범위**: HUD, 안내 문구, 보이스 라인, 챕터·장소 이름, 비행 조작 안내, 감상 라벨까지 화면에 나오는 문자열 전체. 원문 코드의 식별자·구조·주석은 그대로 두고, 표시 지점에서만 한국어로 바꾸는 방식([src/ko.ts](src/ko.ts) 사전 + 치환)을 씁니다.
- **폰트**: 한글 표시를 위해 Noto Sans KR(OFL)을 추가했습니다. 원작의 Space Grotesk, Oxanium, IBM Plex Mono는 그대로 유지됩니다.
- **키 이름**: LMB, RMB, Shift, Space, RB 같은 키 표기는 실제 키캡과 같도록 영문 그대로 두었습니다.
- **원작 보존**: 원문 README는 [README.en.md](README.en.md) 로 보존했습니다. 게임 로직, 에셋, 크레딧은 원작 그대로입니다.
- **라이선스**: 원작과 동일하게 MIT 입니다([LICENSE](LICENSE)). 원작자 요청 시 이 저장소는 비공개로 전환합니다.

## 크레딧

원작 **NULL//DIVINITY** 는 [Drewpatel724](https://github.com/Drewpatel724/null-divinity) 가 만들었고, 제작 기록은 [HOW_IT_WAS_BUILT.md](HOW_IT_WAS_BUILT.md) 에, 프롬프트 원문은 [PROMPTS.md](PROMPTS.md) 에, 빌드 재현 절차는 [BUILD-PROVENANCE.md](BUILD-PROVENANCE.md) 에 있습니다. 미디어 출처와 사용 조건은 [MEDIA.md](MEDIA.md), 서드파티 라이선스는 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt) 를 보세요. 게임 규칙 전체는 [AUDIT-GAMEPLAY.md](AUDIT-GAMEPLAY.md), 렌더링·애니메이션·사운드는 [AUDIT-RENDERING.md](AUDIT-RENDERING.md) 에 정리되어 있습니다.
