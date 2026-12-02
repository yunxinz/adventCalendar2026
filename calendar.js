// Advent calendar content. The page shows whatever stands in this file, so to make a calendar of your own you edit this
// file and put your photographs in photos/ (README.md says how), and nothing else.
//
// It is written like JSON on purpose, with two differences: comments are allowed, and it ends in .js
// (window.ADVENT = { ... }) so the page also opens by double-click, without a server.
// After editing, save and reload the page. Mistakes (a path that is not right, a day missing) are listed at the top of the page,
// not only in the console. A word left out is no mistake: an empty "" shows nothing; in preview mode the last line of the slip
// names the fields of that day that are still empty.
//
// Schedule: a door opens at 00:00 of its day in the given time zone (an IANA zone such as "Asia/Hong_Kong").
// Door 1 opens on firstDay, door 2 the next midnight, and so on. From the day after the last one every door stays open.
//
// A day's photo can have any proportions: landscape, square, 3:4, 9:16. "ratio" only sizes the frame before the photo
// has loaded (written "3:4"); once the photo is in, its own proportions are used.
// "thumb" is the day's square picture: the clue that stands for the photo before the reveal, and the picture on the door
// once the door has been opened. Leave it "" to show a round piece of the photo's middle as the clue instead.
//
// The photos are in photos/, one pair per day: day-1.jpg with day-1-thumb.jpg, and so on. The ones in this template are
// placeholders, each with its day's number on it: replace them with your own, keeping the names. Or put your pictures in
// pictures/ (1.png with 1(1).png for day 1, and so on) and run tools/make-photos.sh, which makes the whole of photos/ from
// them and strips the metadata on the way (in a photo those usually hold the location and the camera).
//
// The words below are placeholders too. Every one of them is yours to write.

window.ADVENT = {
  lang: "zh-CN",

  // The front of the card
  title: "2026 Advent Calendar", // the large line, and the name of the browser tab
  ribbon: "{startShort} – {endShort}", // the small plaque on the striped ribbon; "" leaves it plain
  intro: "每天零点开一扇门，门后面藏着一张过去的照片，和照片拍摄的时间地点和场景。",

  schedule: {
    timezone: "Asia/Hong_Kong", // when a day begins
    firstDay: "2026-12-01", // YYYY-MM-DD, the day door 1 opens
  },

  // The song, if any. A sound file of this project (kept in music/) or a web address (https://…): it plays from the moment
  // the page is open, and starts again when it ends. Browsers keep a page silent until the visitor has tapped once, so on
  // most phones the sound comes with the first tap on the screen; the round button under the doors pauses the song and
  // starts it again. "" switches the music off, and the button with it. Use a song you are allowed to publish.
  music: "",

  // The round slice cut out of the photograph itself, at x / y and enlarged "zoom" times, with the tool that places it
  // in preview mode. Off: the clue is the day's "thumb" picture.
  slice: false,

  // The back of the card
  closing: {
    signOff: "圣诞快乐",
    message: "这里写在最后想说的话。",
    lines: [
      { label: "再从第 1 扇门看起", href: "#day-1" },
      { label: "回到日历", href: "#calendar" },
    ],
    stamp: "", // a small photo for the top-right corner, 3:4; empty shows a white frame
    imprint: "2026 年 12 月", // the printer's line along the bottom edge
  },

  // Words the page needs besides your own. Inside {brackets} the page fills in the value.
  copy: {
    actionToday: "打开今天的门", // the one button on the card, while today's door is unopened
    actionAgain: "再看今天的照片", // the same button once today's door is open
    actionBefore: "第一扇门 {date} 开", // before the first day ({date} is the first day)
    actionAfter: "从第 1 天看起", // after the last day
    prompt:
      "从 {start} 到 {end}，每天零点开一扇门。点开今天的门，看看后面是哪张照片。", // shown when no door is picked
    progress: "已开 {opened} / {count}",
    guess: "猜猜这是什么时候、在哪里拍的", // under the clue and the hint, before the reveal
    reveal: "揭晓答案", // the button that shows the photograph
    next: "下一天",
    locked: "这扇门还锁着",
    lockedBody: "{date} 00:00 才开",
    lockedSoon: "还有 {time}",
    lockedNow: "就快开了，它自己会开",
    close: "收起",
    calendarLabel: "12 月的 25 扇门",
    musicPause: "暂停音乐",
    musicPlay: "播放音乐",
    adminOn: "预览模式：所有门都已解锁",
    adminOff: "退出",
    // only with slice: true
    replay: "再看一眼切片",
    sliceTool: "切片位置（点照片调整）",
    copy: "复制",
    copied: "已复制",
  },

  // The 25 days. Each day:
  //   day         1 to 25
  //   fullPhoto   path to the photo, e.g. "photos/day-1.jpg"; leave it "" to show a white frame
  //   thumb       optional, the square clue picture (and the picture on the door once it is open); "" cuts a round piece out of the middle of the photo
  //   ratio       optional, "3:4" / "4:3" / "9:16" / "1:1" ... to size the frame before the photo has loaded
  //   hint        one line shown with the clue, before the reveal. It stays after it, quoted above the words
  //   dateTaken   when it was taken, shown after the reveal, written however you like ("2024-12-24")
  //   location    where it was taken, shown after the reveal
  //   description the words behind the door, shown after the reveal; "\n" starts a new paragraph
  //   title       optional, a heading over the words; without it the date and the place are the heading
  //   tag         optional, a word or two after the date and the place
  //   credit      optional, { text, url } if the photo is someone else's
  //   slice       optional, { x, y, zoom }, only with slice: true: where the centre of the slice sits on the photo
  //               (0 to 100, from the left and from the top) and how close it is (2 is gentle, 3 is very close)
  days: [
    {
      day: 1,
      fullPhoto: "photos/day-1.jpg",
      thumb: "photos/day-1-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-01",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 2,
      fullPhoto: "photos/day-2.jpg",
      thumb: "photos/day-2-thumb.jpg",
      ratio: "4:3",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-02",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 3,
      fullPhoto: "photos/day-3.jpg",
      thumb: "photos/day-3-thumb.jpg",
      ratio: "9:16",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-03",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 4,
      fullPhoto: "photos/day-4.jpg",
      thumb: "photos/day-4-thumb.jpg",
      ratio: "1:1",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-04",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 5,
      fullPhoto: "photos/day-5.jpg",
      thumb: "photos/day-5-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-05",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 6,
      fullPhoto: "photos/day-6.jpg",
      thumb: "photos/day-6-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-06",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 7,
      fullPhoto: "photos/day-7.jpg",
      thumb: "photos/day-7-thumb.jpg",
      ratio: "4:3",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-07",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 8,
      fullPhoto: "photos/day-8.jpg",
      thumb: "photos/day-8-thumb.jpg",
      ratio: "9:16",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-08",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 9,
      fullPhoto: "photos/day-9.jpg",
      thumb: "photos/day-9-thumb.jpg",
      ratio: "1:1",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-09",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 10,
      fullPhoto: "photos/day-10.jpg",
      thumb: "photos/day-10-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-10",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 11,
      fullPhoto: "photos/day-11.jpg",
      thumb: "photos/day-11-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-11",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 12,
      fullPhoto: "photos/day-12.jpg",
      thumb: "photos/day-12-thumb.jpg",
      ratio: "4:3",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-12",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 13,
      fullPhoto: "photos/day-13.jpg",
      thumb: "photos/day-13-thumb.jpg",
      ratio: "9:16",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-13",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 14,
      fullPhoto: "photos/day-14.jpg",
      thumb: "photos/day-14-thumb.jpg",
      ratio: "1:1",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-14",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 15,
      fullPhoto: "photos/day-15.jpg",
      thumb: "photos/day-15-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-15",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 16,
      fullPhoto: "photos/day-16.jpg",
      thumb: "photos/day-16-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-16",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 17,
      fullPhoto: "photos/day-17.jpg",
      thumb: "photos/day-17-thumb.jpg",
      ratio: "4:3",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-17",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 18,
      fullPhoto: "photos/day-18.jpg",
      thumb: "photos/day-18-thumb.jpg",
      ratio: "9:16",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-18",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 19,
      fullPhoto: "photos/day-19.jpg",
      thumb: "photos/day-19-thumb.jpg",
      ratio: "1:1",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-19",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 20,
      fullPhoto: "photos/day-20.jpg",
      thumb: "photos/day-20-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-20",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 21,
      fullPhoto: "photos/day-21.jpg",
      thumb: "photos/day-21-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-21",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 22,
      fullPhoto: "photos/day-22.jpg",
      thumb: "photos/day-22-thumb.jpg",
      ratio: "4:3",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-22",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 23,
      fullPhoto: "photos/day-23.jpg",
      thumb: "photos/day-23-thumb.jpg",
      ratio: "9:16",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-23",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 24,
      fullPhoto: "photos/day-24.jpg",
      thumb: "photos/day-24-thumb.jpg",
      ratio: "1:1",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-24",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
    {
      day: 25,
      fullPhoto: "photos/day-25.jpg",
      thumb: "photos/day-25-thumb.jpg",
      ratio: "3:4",
      hint: "写一句线索，让人猜猜这是哪张照片",
      dateTaken: "2024-12-25",
      location: "拍摄地点",
      description: "这里写这张照片背后的话，可以不止一段。\n回车一次就是另起一段。",
    },
  ],
};
