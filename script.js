// ===== API 키 설정 =====
// 여기에 본인의 NEIS API 키를 붙여넣으세요!
const API_KEY = "36b5312f460e42d4b02937909401a291";

// ===== 선택된 학교 정보를 저장할 변수 =====
let selectedSchool = null;

// ===== HTML 요소 가져오기 =====
const schoolInput = document.getElementById("schoolInput");
const searchBtn = document.getElementById("searchBtn");
const schoolList = document.getElementById("schoolList");
const tabBtns = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

// ============================================
// 1. 탭 전환 기능
// ============================================
tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    // 모든 탭 버튼의 active 제거
    tabBtns.forEach(b => b.classList.remove("active"));
    // 모든 탭 내용의 active 제거
    tabContents.forEach(c => c.classList.remove("active"));
    
    // 클릭한 버튼에 active 추가
    btn.classList.add("active");
    // 해당하는 탭 내용에 active 추가
    const tabName = btn.dataset.tab;
    document.getElementById(tabName).classList.add("active");
  });
});

// ============================================
// 2. 학교 검색 기능
// ============================================
searchBtn.addEventListener("click", searchSchool);

// 엔터키로도 검색되도록
schoolInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchSchool();
  }
});

async function searchSchool() {
  const schoolName = schoolInput.value.trim();
  
  // 빈칸 체크
  if (schoolName === "") {
    alert("학교 이름을 입력해주세요!");
    return;
  }
  
  // 로딩 메시지 표시
  schoolList.innerHTML = "<p>🔍 검색 중...</p>";
  
  try {
    // NEIS API 주소 만들기
    const url = `https://open.neis.go.kr/hub/schoolInfo?KEY=${API_KEY}&Type=json&pIndex=1&pSize=10&SCHUL_NM=${encodeURIComponent(schoolName)}`;
    
    // API 호출
    const response = await fetch(url);
    const data = await response.json();
    
    // 결과 처리
    if (data.schoolInfo) {
      const schools = data.schoolInfo[1].row;
      displaySchools(schools);
    } else {
      schoolList.innerHTML = "<p>❌ 검색 결과가 없습니다. 학교 이름을 확인해주세요.</p>";
    }
  } catch (error) {
    console.error("에러:", error);
    schoolList.innerHTML = "<p>⚠️ 검색 중 오류가 발생했습니다.</p>";
  }
}

// ============================================
// 3. 학교 목록 화면에 표시
// ============================================
function displaySchools(schools) {
  // 기존 목록 지우기
  schoolList.innerHTML = "";
  
  // 각 학교를 카드로 만들어서 추가
  schools.forEach(school => {
    const card = document.createElement("div");
    card.className = "school-item";
    card.innerHTML = `
      <div class="name">🏫 ${school.SCHUL_NM}</div>
      <div class="region">${school.LCTN_SC_NM} · ${school.ATPT_OFCDC_SC_NM}</div>
    `;
    
    // 카드 클릭 시 학교 선택
    card.addEventListener("click", () => {
      selectSchool(school);
    });
    
    schoolList.appendChild(card);
  });
}

// ============================================
// 4. 학교 선택 처리
// ============================================
function selectSchool(school) {
selectedSchool = {
    name: school.SCHUL_NM,
    eduCode: school.ATPT_OFCDC_SC_CODE,   // 교육청 코드
    schoolCode: school.SD_SCHUL_CODE,     // 학교 코드
    region: school.LCTN_SC_NM,
    kind: school.SCHUL_KND_SC_NM          // 학교급: "초등학교"/"중학교"/"고등학교"
  };
  
  // 선택 완료 메시지
  schoolList.innerHTML = `
    <div class="school-item" style="background: #e8edff; border: 2px solid #667eea;">
      <div class="name">✅ ${selectedSchool.name} 선택됨</div>
      <div class="region">${selectedSchool.region} · 아래 탭에서 정보를 확인하세요!</div>
    </div>
  `;
  
console.log("선택된 학교:", selectedSchool);
  
  // 자동으로 정보 불러오기
  loadMeal(getTodayString());                                // 🍱 오늘 급식
  const today = new Date();
  loadSchedule(today.getFullYear(), today.getMonth() + 1);    // 📅 이번 달 학사일정
  loadTimetable(1, 1);                                       // 📚 1학년 1반 시간표 (기본)
}


// ============================================
// 5. 급식 정보 가져오기
// ============================================

// 학교 선택되면 자동으로 오늘 급식 불러오기
// (selectSchool 함수 안에서 호출하도록 곧 수정할 거예요)

async function loadMeal(dateStr) {
  // 학교가 선택되지 않았으면 중단
  if (!selectedSchool) {
    document.getElementById("meal").innerHTML = "<p>학교를 먼저 선택해주세요.</p>";
    return;
  }
  
  const mealDiv = document.getElementById("meal");
  mealDiv.innerHTML = "<p>🔍 급식 정보를 불러오는 중...</p>";
  
  try {
    // 급식 API URL 만들기
    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${API_KEY}&Type=json&ATPT_OFCDC_SC_CODE=${selectedSchool.eduCode}&SD_SCHUL_CODE=${selectedSchool.schoolCode}&MLSV_YMD=${dateStr}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    // 결과 처리
    if (data.mealServiceDietInfo) {
      const meals = data.mealServiceDietInfo[1].row;
      displayMeal(meals, dateStr);
    } else {
      mealDiv.innerHTML = `
        ${createDatePicker(dateStr)}
        <p style="margin-top: 20px;">😥 ${formatDate(dateStr)}의 급식 정보가 없습니다.</p>
        <p style="color: #888; font-size: 13px;">주말이거나 방학일 수 있어요.</p>
      `;
      attachDatePickerEvent();
    }
  } catch (error) {
    console.error("급식 에러:", error);
    mealDiv.innerHTML = "<p>⚠️ 급식 정보를 불러오는 중 오류가 발생했어요.</p>";
  }
}

// ============================================
// 6. 급식 정보 화면에 예쁘게 표시
// ============================================
function displayMeal(meals, dateStr) {
  const mealDiv = document.getElementById("meal");
  
  // 식사 종류별 아이콘
  const mealIcons = {
    "조식": "🌅",
    "중식": "🍚",
    "석식": "🌙"
  };
  
  // 날짜 선택기 + 급식 카드들 HTML 만들기
  let html = createDatePicker(dateStr);
  
  meals.forEach(meal => {
    const mealName = meal.MMEAL_SC_NM;    // 조식/중식/석식
    const dishes = meal.DDISH_NM           // 메뉴들 (줄바꿈<br/>으로 구분)
      .replace(/<br\/>/g, "\n")           // <br/>을 줄바꿈으로
      .replace(/\([^)]*\)/g, "")           // 괄호 안 알레르기 정보 제거
      .split("\n")                         // 줄바꿈으로 나눔
      .filter(d => d.trim() !== "");       // 빈 줄 제거
    
    const calorie = meal.CAL_INFO || "";   // 칼로리 정보
    
    html += `
      <div class="meal-card">
        <div class="meal-header">
          <h3>${mealIcons[mealName] || "🍽️"} ${mealName}</h3>
          <span class="calorie">${calorie}</span>
        </div>
        <ul class="dish-list">
          ${dishes.map(d => `<li>${d.trim()}</li>`).join("")}
        </ul>
      </div>
    `;
  });
  
  mealDiv.innerHTML = html;
  attachDatePickerEvent();
}

// ============================================
// 7. 날짜 선택기 HTML 만들기
// ============================================
function createDatePicker(dateStr) {
  // "20260420" → "2026-04-20" 형식으로 변환
  const formatted = `${dateStr.slice(0,4)}-${dateStr.slice(4,6)}-${dateStr.slice(6,8)}`;
  return `
    <div class="date-picker">
      <label>📅 날짜 선택: </label>
      <input type="date" id="mealDate" value="${formatted}">
    </div>
  `;
}

// 날짜 선택기에 이벤트 붙이기
function attachDatePickerEvent() {
  const dateInput = document.getElementById("mealDate");
  if (dateInput) {
    dateInput.addEventListener("change", (e) => {
      // "2026-04-20" → "20260420"으로 변환
      const newDate = e.target.value.replace(/-/g, "");
      loadMeal(newDate);
    });
  }
}

// ============================================
// 8. 오늘 날짜를 YYYYMMDD 형식으로 반환
// ============================================
function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

// "20260420" → "2026년 4월 20일" 형식
function formatDate(dateStr) {
  const year = dateStr.slice(0, 4);
  const month = parseInt(dateStr.slice(4, 6));
  const day = parseInt(dateStr.slice(6, 8));
  return `${year}년 ${month}월 ${day}일`;
}
// ============================================
// 9. 학사일정 가져오기
// ============================================

async function loadSchedule(year, month) {
  if (!selectedSchool) {
    document.getElementById("schedule").innerHTML = "<p>학교를 먼저 선택해주세요.</p>";
    return;
  }
  
  const scheduleDiv = document.getElementById("schedule");
  scheduleDiv.innerHTML = "<p>🔍 학사일정을 불러오는 중...</p>";
  
  try {
    // 해당 월의 첫날과 말일 만들기
    const fromDate = `${year}${String(month).padStart(2, "0")}01`;
    const lastDay = new Date(year, month, 0).getDate();  // 그 달의 마지막 날
    const toDate = `${year}${String(month).padStart(2, "0")}${String(lastDay).padStart(2, "0")}`;
    
    const url = `https://open.neis.go.kr/hub/SchoolSchedule?KEY=${API_KEY}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${selectedSchool.eduCode}&SD_SCHUL_CODE=${selectedSchool.schoolCode}&AA_FROM_YMD=${fromDate}&AA_TO_YMD=${toDate}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.SchoolSchedule) {
      const schedules = data.SchoolSchedule[1].row;
      displaySchedule(schedules, year, month);
    } else {
      scheduleDiv.innerHTML = `
        ${createMonthPicker(year, month)}
        <p style="margin-top: 20px;">😥 ${year}년 ${month}월에 등록된 학사일정이 없습니다.</p>
      `;
      attachMonthPickerEvent();
    }
  } catch (error) {
    console.error("학사일정 에러:", error);
    scheduleDiv.innerHTML = "<p>⚠️ 학사일정을 불러오는 중 오류가 발생했어요.</p>";
  }
}

// ============================================
// 10. 학사일정 화면에 표시
// ============================================
function displaySchedule(schedules, year, month) {
  const scheduleDiv = document.getElementById("schedule");
  
  let html = createMonthPicker(year, month);
  html += `<div class="schedule-list">`;
  
  // 중복 일정 제거 (NEIS는 학년별로 같은 일정을 여러 번 돌려줘요)
  const uniqueSchedules = [];
  const seen = new Set();
  schedules.forEach(s => {
    const key = `${s.AA_YMD}-${s.EVENT_NM}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueSchedules.push(s);
    }
  });
  
  uniqueSchedules.forEach(schedule => {
    const date = schedule.AA_YMD;
    const eventName = schedule.EVENT_NM;
    const content = schedule.EVENT_CNTNT || "";
    
    // 날짜 포맷: "20260420" → "04.20 (월)"
    const dayOfWeek = getDayOfWeek(date);
    const mmdd = `${date.slice(4,6)}.${date.slice(6,8)}`;
    
    html += `
      <div class="schedule-item">
        <div class="schedule-date">
          <span class="mmdd">${mmdd}</span>
          <span class="dow">${dayOfWeek}</span>
        </div>
        <div class="schedule-info">
          <div class="event-name">${eventName}</div>
          ${content ? `<div class="event-content">${content}</div>` : ""}
        </div>
      </div>
    `;
  });
  
  html += `</div>`;
  scheduleDiv.innerHTML = html;
  attachMonthPickerEvent();
}

// ============================================
// 11. 월 선택기
// ============================================
function createMonthPicker(year, month) {
  return `
    <div class="month-picker">
      <button class="month-btn" id="prevMonth">◀</button>
      <span class="month-label">${year}년 ${month}월</span>
      <button class="month-btn" id="nextMonth">▶</button>
    </div>
  `;
}

function attachMonthPickerEvent() {
  const prev = document.getElementById("prevMonth");
  const next = document.getElementById("nextMonth");
  const label = document.querySelector(".month-label");
  
  if (!prev || !next || !label) return;
  
  // 현재 표시된 년/월 추출
  const match = label.textContent.match(/(\d+)년 (\d+)월/);
  if (!match) return;
  let year = parseInt(match[1]);
  let month = parseInt(match[2]);
  
  prev.addEventListener("click", () => {
    month--;
    if (month < 1) { month = 12; year--; }
    loadSchedule(year, month);
  });
  
  next.addEventListener("click", () => {
    month++;
    if (month > 12) { month = 1; year++; }
    loadSchedule(year, month);
  });
}

// 요일 구하기: "20260420" → "월"
function getDayOfWeek(dateStr) {
  const year = parseInt(dateStr.slice(0, 4));
  const month = parseInt(dateStr.slice(4, 6)) - 1;  // JS는 0월부터
  const day = parseInt(dateStr.slice(6, 8));
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return days[new Date(year, month, day).getDay()];
}
// ============================================
// 12. 시간표 가져오기
// ============================================

async function loadTimetable(grade, classNum) {
  if (!selectedSchool) {
    document.getElementById("timetable").innerHTML = "<p>학교를 먼저 선택해주세요.</p>";
    return;
  }
  
  const ttDiv = document.getElementById("timetable");
  ttDiv.innerHTML = renderTimetableControls(grade, classNum) + "<p>🔍 시간표를 불러오는 중...</p>";
  attachTimetableControlEvent();
  
  // 학교급별 API 엔드포인트 결정
  let endpoint;
  if (selectedSchool.kind === "초등학교") endpoint = "elsTimetable";
  else if (selectedSchool.kind === "중학교") endpoint = "misTimetable";
  else endpoint = "hisTimetable";  // 고등학교 (기본)
  
  try {
    // 이번 주 월요일 ~ 금요일 날짜
    const { monday, friday } = getThisWeekRange();
    
    const url = `https://open.neis.go.kr/hub/${endpoint}?KEY=${API_KEY}&Type=json&pIndex=1&pSize=200&ATPT_OFCDC_SC_CODE=${selectedSchool.eduCode}&SD_SCHUL_CODE=${selectedSchool.schoolCode}&GRADE=${grade}&CLASS_NM=${classNum}&TI_FROM_YMD=${monday}&TI_TO_YMD=${friday}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    const result = data[endpoint];
    if (result) {
      displayTimetable(result[1].row, grade, classNum);
    } else {
      ttDiv.innerHTML = renderTimetableControls(grade, classNum) + 
        `<p style="margin-top: 20px;">😥 ${grade}학년 ${classNum}반의 이번 주 시간표가 없습니다.</p>`;
      attachTimetableControlEvent();
    }
  } catch (error) {
    console.error("시간표 에러:", error);
    ttDiv.innerHTML = "<p>⚠️ 시간표를 불러오는 중 오류가 발생했어요.</p>";
  }
}

// ============================================
// 13. 시간표를 표 형태로 화면에 표시
// ============================================
function displayTimetable(rows, grade, classNum) {
  const ttDiv = document.getElementById("timetable");
  
  // 날짜별로 그룹화 {날짜: [교시별 과목]}
  const grouped = {};
  rows.forEach(r => {
    const date = r.ALL_TI_YMD;
    if (!grouped[date]) grouped[date] = {};
    grouped[date][r.PERIO] = r.ITRT_CNTNT;
  });
  
  // 정렬된 날짜 목록
  const dates = Object.keys(grouped).sort();
  if (dates.length === 0) {
    ttDiv.innerHTML = renderTimetableControls(grade, classNum) + "<p>시간표 데이터가 없어요.</p>";
    attachTimetableControlEvent();
    return;
  }
  
  // 최대 교시 구하기
  let maxPeriod = 0;
  rows.forEach(r => {
    const p = parseInt(r.PERIO);
    if (p > maxPeriod) maxPeriod = p;
  });
  
  // 표 HTML 만들기
  let html = renderTimetableControls(grade, classNum);
  html += `<table class="timetable">`;
  
  // 헤더 (요일)
  html += `<thead><tr><th>교시</th>`;
  dates.forEach(d => {
    const mmdd = `${d.slice(4,6)}/${d.slice(6,8)}`;
    const dow = getDayOfWeek(d);
    html += `<th>${dow}<br><span class="tt-date">${mmdd}</span></th>`;
  });
  html += `</tr></thead><tbody>`;
  
  // 교시별 행
  for (let p = 1; p <= maxPeriod; p++) {
    html += `<tr><td class="period-cell">${p}교시</td>`;
    dates.forEach(d => {
      const subject = grouped[d][p] || "-";
      html += `<td>${subject}</td>`;
    });
    html += `</tr>`;
  }
  
  html += `</tbody></table>`;
  ttDiv.innerHTML = html;
  attachTimetableControlEvent();
}

// ============================================
// 14. 시간표 학년/반 선택 UI
// ============================================
function renderTimetableControls(grade, classNum) {
  return `
    <div class="timetable-controls">
      <label>학년:
        <select id="ttGrade">
          ${[1,2,3,4,5,6].map(g => `<option value="${g}" ${g==grade?"selected":""}>${g}학년</option>`).join("")}
        </select>
      </label>
      <label>반:
        <select id="ttClass">
          ${Array.from({length: 15}, (_, i) => i+1).map(c => `<option value="${c}" ${c==classNum?"selected":""}>${c}반</option>`).join("")}
        </select>
      </label>
      <button id="ttLoadBtn">조회</button>
    </div>
  `;
}

function attachTimetableControlEvent() {
  const btn = document.getElementById("ttLoadBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      const g = document.getElementById("ttGrade").value;
      const c = document.getElementById("ttClass").value;
      loadTimetable(g, c);
    });
  }
}

// 이번 주 월요일~금요일 구하기
function getThisWeekRange() {
  const today = new Date();
  const day = today.getDay();  // 0=일, 1=월, ..., 6=토
  const diffToMonday = day === 0 ? -6 : 1 - day;
  
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  
  return {
    monday: dateToString(monday),
    friday: dateToString(friday)
  };
}

function dateToString(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}