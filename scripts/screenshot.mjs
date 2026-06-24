import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const BASE = 'http://localhost:5173';
const OUT  = 'docs';
mkdirSync(OUT, { recursive: true });

const ADMIN_PW = 'admin1234';

async function shot(page, filename, { width = 390 } = {}) {
  await page.setViewportSize({ width, height: 844 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${filename}`, fullPage: true });
  console.log(`✓ ${filename}`);
}

(async () => {
  const browser = await chromium.launch();
  const ctx     = await browser.newContext();
  const page    = await ctx.newPage();

  // 1. 홈 화면
  await page.goto(BASE);
  await shot(page, 'screenshot-home.png');

  // 2. 퀴즈 목록 (이름/소속 입력 후)
  await page.fill('input[placeholder="홍길동"]', '테스트유저');
  await page.fill('input[placeholder="예: 개발팀, 마케팅팀"]', '개발팀');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1500);
  await shot(page, 'screenshot-quiz-list.png');

  // 3. 관리자 로그인
  await page.goto(`${BASE}/admin/login`);
  await shot(page, 'screenshot-admin-login.png');

  // 4. 관리자 대시보드
  await page.fill('input[type="password"]', ADMIN_PW);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1500);
  await shot(page, 'screenshot-admin.png');

  // 5. 퀴즈 생성 폼
  await page.goto(`${BASE}/admin/create`);
  await page.waitForTimeout(500);
  await shot(page, 'screenshot-create.png');

  await browser.close();
  console.log('\n📸 스크린샷 완료!');
})();
