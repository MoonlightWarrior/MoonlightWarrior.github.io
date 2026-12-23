# blog.eclipser.dev

Moonlight_ 블로그. Jekyll로 만들고, `main`에 푸시하면 GitHub Actions(`.github/workflows/pages-deploy.yml`)가 빌드, 링크 검사, 배포까지 한다. 테마 젬은 쓰지 않는다. 화면은 전부 이 저장소 안에 있다.

## 글 쓰기

`_posts/2027-01-05-이름.md` 파일을 만든다. 주소는 `blog.eclipser.dev/이름`이 된다.

```yaml
---
title: 글 제목
date: 2027-01-05 00:00:00 +0900   # +0900이 없으면 그날 오전 9시부터 보인다
categories: [Roadmaps]        # 첫 번째 것이 목록의 카테고리다
tag: ['2027']
description: 목록과 링크 미리보기에 나오는 한 줄
photo:                        # 없어도 된다
  file: /images/photos/이름.webp
  alt: 사진에 무엇이 보이는지
  caption: 사진 아래에 적을 장소   # 없어도 된다
  position: 50% 40%           # 잘릴 때 꼭 보여야 하는 곳 (가로 세로, 0%는 왼쪽 위)
published: true               # false면 숨긴다
---
```

- 숨긴 글을 다시 보이게 하려면 `published: true`로 바꾸면 된다. 보이는 글의 카테고리가 둘 이상이 되면 카테고리 고르는 줄이 저절로 생긴다.
- 수식은 `$...$`, `$$...$$`로 쓴다. 수식이 있는 글에서만 KaTeX를 불러온다.
- 날짜 옆의 달은 그날 밤 9시(KST)의 위상을 빌드할 때 계산한 것이다. 따로 할 일은 없다.
- `drawings: true`를 넣으면 글 속의 그림이 어두운 화면에서도 밝은 판 위에 놓인다. 흰 바탕에 그린 그림에 쓴다.

### 사진 준비

```shell
python tools/photo.py ~/Downloads/사진.jpg 이름 "50% 40%"
```

`images/photos/`에 큰 사진, 작은 사진 두 장, 링크 미리보기용 사진을 만든다. 촬영 위치 같은 메타데이터는 지워진다. Pillow가 필요하다(`pip install pillow`).

### 여러 장 넘겨 보기

```html
<div class="slideshow-container">
  <div class="mySlides">
    <img src="/images/폴더/1.jpg" alt="사진 설명">
    <div class="text">사진 아래에 나올 말</div>
  </div>
  <div class="mySlides">
    ...
  </div>
</div>
```

버튼, 화살표 키, 밀어서 넘기기는 테마가 붙인다. 글 안에 `<style>`이나 `<script>`를 넣을 필요는 없다. `mySlides` 하나만 따로 쓰면 설명이 붙은 사진 한 장이 된다.

## About 고치기

| 무엇 | 어디 |
|:--|:--|
| 소개 글, 사진, 군 복무 문장, 프로젝트 | `about.md` |
| 수상 (이름, 결과, 대회 링크) | `_data/awards.yml` |
| 시간표 | `_data/courses.yml` |
| 연락처 | `_data/contact.yml` |

수상 한 줄은 이렇게 더한다.

```yaml
    - name: "2027 UCPC 본선"
      result: "10th place"
      link: https://2027.ucpc.me/
```

## 내 컴퓨터에서 보기

```shell
bundle install
bash tools/run.sh     # http://127.0.0.1:4000, 고치면 바로 바뀐다
bash tools/test.sh    # 배포할 때와 같은 빌드와 링크 검사
```

숨긴 글까지 보려면 `bundle exec jekyll serve --unpublished`.

## 구조

- `_layouts`, `_includes`: 페이지 틀. `assets/css`, `assets/js`: 페이지마다 한 파일씩.
- `_plugins/moon.rb`: 달의 위상. `_plugins/post-body.rb`: 글의 제목 단계, 사진, 코드, 수식, 검색용 본문. `_plugins/files.rb`: 사진 크기와 파일 주소.
- `sw.min.js`, `app.min.js`: 예전 테마가 방문자 브라우저에 심어 둔 서비스 워커를 지우는 파일. 지우면 예전 방문자에게 옛 화면이 계속 보일 수 있으니 그대로 둔다.
- `index.html`의 `redirect_from`: 예전에 있던 카테고리, 태그, 보관함 주소.
- `_includes/footer.html`의 다음 개기월식 날짜는 2029년 1월 1일이 지나면 바꿔야 한다.

글꼴은 IBM Plex Sans KR과 IBM Plex Mono(SIL OFL), 아이콘은 Phosphor(MIT), 수식은 KaTeX(MIT), 달 표면은 NASA SVS CGI Moon Kit이다.
