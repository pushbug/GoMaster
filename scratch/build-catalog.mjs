import fs from 'node:fs';
import path from 'node:path';

function extractMoves(sgfPath) {
  const txt = fs.readFileSync(sgfPath, 'utf8');
  return [...txt.matchAll(/;([BW])\[([a-t]{2})\]/gi)].map((m) => ({
    color: m[1].toUpperCase(),
    coord: m[2].toLowerCase(),
  }));
}

function escapeSgfComment(text) {
  return text.replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
}

function buildSgf(meta, moves, commentsByMove) {
  const rootComment = commentsByMove[0] ? `C[${escapeSgfComment(commentsByMove[0])}]` : '';
  const header = `(;FF[4]GM[1]SZ[19]KM[${meta.komi}]PB[${meta.blackPlayer}]BR[${meta.blackRank}]PW[${meta.whitePlayer}]WR[${meta.whiteRank}]DT[${meta.date}]RE[${meta.result}]${rootComment}`;
  const body = moves
    .map((m, idx) => {
      const moveNum = idx + 1;
      const comment = commentsByMove[moveNum]
        ? `C[${escapeSgfComment(commentsByMove[moveNum])}]`
        : '';
      return `;${m.color}[${m.coord}]${comment}`;
    })
    .join('');
  return `${header}${body})`;
}

const specs = [
  {
    id: 'alphago-lee-2016-g1',
    file: '/tmp/sgfs/ag_g1.sgf',
    title: 'AlphaGo vs Lee Sedol — Game 1',
    titleTh: 'AlphaGo vs อี เซดล — เกมที่ 1',
    category: 'alphago',
    blackPlayer: 'Lee Sedol',
    blackRank: '9p',
    whitePlayer: 'AlphaGo',
    whiteRank: 'AI',
    date: '2016-03-09',
    event: 'Google DeepMind Challenge Match',
    result: 'W+R',
    komi: 7.5,
    boardSize: 19,
    summaryTh:
      'เกมประวัติศาสตร์นัดเปิดสนามที่ AI เอาชนะแชมป์โลก 9 ดั้งด้วยหมากเปิดแปลกใหม่และการคำนวณช่วงกลางกระดาน (186 ตา)',
    comments: {
      0: 'เกมที่ 1 Google DeepMind Challenge Match (2016) — ชัยชนะนัดแรกของ AlphaGo เหนือยอดฝีมือ 9 ดั้ง',
      1: 'อี เซดล เปิดหมากด้วย Komoku มุมขวาบน (R16)',
      2: 'AlphaGo ตอบรับที่ Hoshi มุมซ้ายล่าง (D4)',
      102: 'AlphaGo วางหมากบุกลึกฝั่งขวา (R10) พลิกเกมกลางกระดานอย่างเหนือความคาดหมาย',
      186: 'AlphaGo ชนะบายในตาที่ 186 เมื่ออี เซดล ยอมแพ้หลังนับแต้มแล้วไล่ไม่ทัน',
    },
  },
  {
    id: 'alphago-lee-2016-g2',
    file: '/tmp/sgfs/ag_g2.sgf',
    title: 'AlphaGo vs Lee Sedol — Game 2',
    titleTh: 'AlphaGo vs อี เซดล — เกมที่ 2 หมากไต่แถว 5',
    category: 'alphago',
    blackPlayer: 'AlphaGo',
    blackRank: 'AI',
    whitePlayer: 'Lee Sedol',
    whiteRank: '9p',
    date: '2016-03-10',
    event: 'Google DeepMind Challenge Match',
    result: 'B+R',
    komi: 7.5,
    boardSize: 19,
    summaryTh:
      'เกม 211 ตาที่ AlphaGo สร้างความตะลึงทั่วโลกด้วยตาที่ 37 (กดไหล่แถวที่ 5) จนได้รับการยกย่องว่าเปลี่ยนทฤษฎีหมากล้อมยุคใหม่',
    comments: {
      0: 'เกมที่ 2 Google DeepMind Challenge Match (2016) — เกมแห่งตาที่ 37 อันลือลั่น',
      1: 'AlphaGo ได้เล่นหมากดำ เปิดที่ Hoshi มุมขวาบน (Q16)',
      37: 'ตาที่ 37 ในตำนาน! AlphaGo กดไหล่แถวที่ 5 (P10) ซึ่งมนุษย์แทบไม่เคยคิดเล่นในยุคนั้น',
      211: 'AlphaGo คุมเกมปิดท้ายได้อย่างสมบูรณ์ คว้าชัยชนะ 2-0 ในตาที่ 211',
    },
  },
  {
    id: 'alphago-lee-2016-g4',
    file: '/tmp/sgfs/ag_g4.sgf',
    title: "AlphaGo vs Lee Sedol — Game 4 (God's Touch)",
    titleTh: 'AlphaGo vs อี เซดล — เกมที่ 4 หมากเทวดา',
    category: 'alphago',
    blackPlayer: 'AlphaGo',
    blackRank: 'AI',
    whitePlayer: 'Lee Sedol',
    whiteRank: '9p',
    date: '2016-03-13',
    event: 'Google DeepMind Challenge Match',
    result: 'W+R',
    komi: 7.5,
    boardSize: 19,
    summaryTh:
      'ชัยชนะหนึ่งเดียวของมนุษย์เหนือ AlphaGo ด้วยหมากแทรก (Warikomi) ตาที่ 78 ของอี เซดล ที่ทำให้ระบบประเมินของ AI ปั่นป่วน (180 ตา)',
    comments: {
      0: 'เกมที่ 4 แห่งความทรงจำ: ชัยชนะหนึ่งเดียวของมนุษย์เหนือ AlphaGo',
      1: 'AlphaGo เปิดเกมด้วย Hoshi มุมขวาบน (Q16)',
      78: 'ตาที่ 78 "หมากเทวดา" (God\'s Touch)! อี เซดล แทรก Warikomi กลางกระดาน (L11) พลิกเกมอย่างปาฏิหาริย์',
      180: 'AlphaGo ยอมแพ้ในตาที่ 180 อี เซดล กู้ศักดิ์ศรีให้มนุษยชาติสำเร็จ',
    },
  },
  {
    id: 'alphago-lee-2016-g5',
    file: '/tmp/sgfs/ag_g5.sgf',
    title: 'AlphaGo vs Lee Sedol — Game 5',
    titleTh: 'AlphaGo vs อี เซดล — เกมที่ 5 ศึกปิดฉาก',
    category: 'alphago',
    blackPlayer: 'Lee Sedol',
    blackRank: '9p',
    whitePlayer: 'AlphaGo',
    whiteRank: 'AI',
    date: '2016-03-15',
    event: 'Google DeepMind Challenge Match',
    result: 'W+R',
    komi: 7.5,
    boardSize: 19,
    summaryTh:
      'ศึกปิดซีรีส์อันยาวนาน 280 ตาที่ต่อสู้กันอย่างสูสีตั้งแต่เปิดกระดานจนถึงช่วงโยเซะท้ายเกม ก่อน AlphaGo เฉือนชนะไปได้',
    comments: {
      0: 'เกมที่ 5 นัดปิดฉาก Google DeepMind Challenge Match (2016) ยาวถึง 280 ตา',
      1: 'อี เซดล ขอเลือกหมากดำอีกครั้งเพื่อท้าทายโคมิ 7.5 แต้ม',
      280: 'จบเกมในตาที่ 280 AlphaGo ชนะบาย ปิดซีรีส์ด้วยสกอร์ 4-1',
    },
  },
  {
    id: 'shusaku-ear-reddening-1846',
    file: '/tmp/sgfs/mimiaka.sgf',
    title: 'Honinbo Shusaku — The Ear-Reddening Game',
    titleTh: 'โฮนินโบ ชูซากุ — เกมหูแดง',
    category: 'shusaku',
    blackPlayer: 'Honinbo Shusaku',
    blackRank: '4p',
    whitePlayer: 'Inoue Genan Inseki',
    whiteRank: '8p',
    date: '1846-07-21',
    event: 'Osaka Classic Match',
    result: 'B+2',
    komi: 0,
    boardSize: 19,
    summaryTh:
      'ตำนานหมากล้อมยุคเอโดะ 325 ตา ชูซากุในวัย 17 ปีวางหมากดำตาที่ 127 กลางกระดานจนเก็นอัน อินเซกิระดับ 8 ดั้งหูแดงด้วยความตกตะลึง',
    comments: {
      0: 'เกมหูแดงอันเป็นตำนาน (1846) — โฮนินโบ ชูซากุ (ดำ) พบ อิโนอุเอะ เก็นอัน อินเซกิ (ขาว) ไม่มีโคมิ',
      1: 'ชูซากุเปิดหมากด้วย Komoku มุมขวาบน (R16)',
      127: 'ตาที่ 127 "หมากหูแดง" (Ear-Reddening Move) ที่ K11! เชื่อมกลุ่มกลางกระดาน ลดพื้นที่ขาว และกดดันกลุ่มดำพร้อมกันในตาเดียว',
      325: 'ปิดฉากโยเซะอันเข้มข้นในตาที่ 325 ชูซากุชนะไป 2 แต้ม (B+2)',
    },
  },
  {
    id: 'shusaku-sanrensei-classic',
    file: '/tmp/sgfs/shusaku_ota_1853.sgf',
    title: 'Honinbo Shusaku vs Ota Yuzo (30-Game Match G10)',
    titleTh: 'โฮนินโบ ชูซากุ vs โอตะ ยูโซ — ศึกล้างตา 30 กระดาน เกมที่ 10',
    category: 'shusaku',
    blackPlayer: 'Honinbo Shusaku',
    blackRank: '6p',
    whitePlayer: 'Ota Yuzo',
    whiteRank: '7p',
    date: '1853-05-02',
    event: 'Sanjubango (30-Game Match)',
    result: 'B+11',
    komi: 0,
    boardSize: 19,
    summaryTh:
      'เกมที่ 10 แห่งศึกมาราธอน 30 กระดาน (Sanjubango) ปี 1853 ชูซากุคุมพื้นที่และความหนาได้อย่างหมดจด เอาชนะไป 11 แต้มใน 225 ตา',
    comments: {
      0: 'ศึก Sanjubango เกมที่ 10 (1853) — หนึ่งในแมตช์ที่ยิ่งใหญ่ที่สุดในยุคเอโดะ',
      1: 'ชูซากุวาง Komoku มุมซ้ายล่าง (C4)',
      225: 'จบเกมในตาที่ 225 โฮนินโบ ชูซากุ ชนะ 11 แต้ม (B+11)',
    },
  },
  {
    id: 'go-seigen-shusai-1933',
    file: '/tmp/sgfs/go_seigen_1933.sgf',
    title: 'Go Seigen vs Honinbo Shusai (Game of the Century)',
    titleTh: 'โก เซเก็น vs โฮนินโบ ชูไซ — เกมแห่งศตวรรษ',
    category: 'classic',
    blackPlayer: 'Go Seigen',
    blackRank: '5p',
    whitePlayer: 'Honinbo Shusai',
    whiteRank: '9p',
    date: '1933-10-16',
    event: 'Yomiuri Shimbun Special Match',
    result: 'W+2',
    komi: 0,
    boardSize: 19,
    summaryTh:
      'เกมเปิดประวัติศาสตร์ 252 ตาที่โก เซเก็น เล่น San-San (3-3), Hoshi (4-4) และ Tengen (จุดกลางกระดาน) ปลุกกระแส Shin-Fuseki สมัยใหม่',
    comments: {
      0: 'เกมแห่งศตวรรษ (1933) — โก เซเก็น 5 ดั้ง ท้าชิงเมจิน โฮนินโบ ชูไซ 9 ดั้ง',
      1: 'ตาที่ 1: San-San มุมขวาบน (R17) แหวกขนบหมากล้อมดั้งเดิมตั้งแต่ตาแรก',
      3: 'ตาที่ 3: Hoshi มุมซ้ายล่าง (D4)',
      5: 'ตาที่ 5 อันโด่งดัง! โก เซเก็น วางที่ Tengen (K10) ใจกลางกระดาน',
      160: 'ตาที่ 160 เมียวชุอันเลื่องชื่อของฝ่ายขาว (H8) ที่ช่วยพลิกสถานการณ์กลับมาชนะได้',
      252: 'จบเกมในตาที่ 252 โฮนินโบ ชูไซ เฉือนชนะไป 2 แต้ม (W+2)',
    },
  },
  {
    id: 'cho-hunhyun-lee-changho-classic',
    file: '/tmp/sgfs/cho_lee_1996.sgf',
    title: 'Cho Hunhyun vs Lee Changho — 40th Kuksu Title (1996)',
    titleTh: 'โช ฮุนฮยอน vs อี ชางโฮ — ศึกชิงแชมป์คุกซู ครั้งที่ 40',
    category: 'classic',
    blackPlayer: 'Cho Hunhyun',
    blackRank: '9p',
    whitePlayer: 'Lee Changho',
    whiteRank: '9p',
    date: '1996-11-21',
    event: '40th Korean Kuksu Title Match',
    result: 'W+1.5',
    komi: 5.5,
    boardSize: 19,
    summaryTh:
      'การปะทะ 261 ตาระหว่างสไตล์ดุดันของอาจารย์โช ฮุนฮยอน กับความนิ่งและแม่นยำช่วงท้ายเกมของศิษย์เอก อี ชางโฮ ก่อนเฉือนชนะ 1.5 แต้ม',
    comments: {
      0: 'ศึกชิงแชมป์คุกซู ครั้งที่ 40 (1996) — การพบกันของสองตำนานเกาหลีใต้ โช ฮุนฮยอน vs อี ชางโฮ',
      1: 'โช ฮุนฮยอน เปิดเกมด้วย Hoshi มุมขวาบน (Q16)',
      261: 'จบเกมในตาที่ 261 อี ชางโฮ แสดงพลังโยเซะอันเหนือชั้น เฉือนชนะ 1.5 แต้ม (W+1.5)',
    },
  },
];

const catalog = specs.map((spec) => {
  const moves = extractMoves(spec.file);
  return {
    id: spec.id,
    title: spec.title,
    titleTh: spec.titleTh,
    category: spec.category,
    blackPlayer: spec.blackPlayer,
    blackRank: spec.blackRank,
    whitePlayer: spec.whitePlayer,
    whiteRank: spec.whiteRank,
    date: spec.date,
    event: spec.event,
    result: spec.result,
    komi: spec.komi,
    boardSize: spec.boardSize,
    moveCount: moves.length,
    summaryTh: spec.summaryTh,
    sgf: buildSgf(spec, moves, spec.comments),
  };
});

const outPath = path.resolve(process.cwd(), 'data/pro-games/catalog.json');
fs.writeFileSync(outPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(
  'Wrote catalog.json:',
  catalog.map((g) => ({ id: g.id, moveCount: g.moveCount, sgfBytes: g.sgf.length }))
);
