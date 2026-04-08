/**
 * HeroSiege Data Server (Google Apps Script)
 *
 * 배포 방법:
 *  1) 스프레드시트 → 확장 프로그램 → Apps Script
 *  2) 이 파일 내용을 Code.gs 에 붙여넣기
 *  3) 우상단 [배포] → [새 배포]
 *     - 유형: 웹 앱
 *     - 실행 사용자: 나
 *     - 액세스 권한: 모든 사용자 (누구나)
 *  4) 배포 후 발급되는 웹 앱 URL을 클라이언트에 전달
 *
 * 사용 예 (클라이언트):
 *   GET {WEB_APP_URL}                  → 모든 시트 JSON 반환
 *   GET {WEB_APP_URL}?sheet=MonsterInfo → 특정 시트 JSON 반환
 *
 * 응답 구조:
 *   {
 *     "ok": true,
 *     "sheets": {
 *       "MonsterInfo": {
 *         "columns": ["monster_id", "monster_name", ...],
 *         "types":   ["int",        "string",        ...],
 *         "rows": [
 *           { "monster_id": 1, "monster_name": "Zombie", ... },
 *           ...
 *         ]
 *       },
 *       ...
 *     }
 *   }
 *
 * 파싱 규칙 (data_table_policy.md 준수):
 *  - 1번 행: 주석 (무시)
 *  - 2번 행: 컬럼명 (snake_case)
 *  - 3번 행: 데이터형 (int / long / float / string / enum:Type / bool)
 *  - 4번 행부터: 실제 데이터
 *  - 컬럼명이 '#' 으로 시작하면 해당 컬럼 무시
 *  - 1번 컬럼이 '#IGNORE_ROW' 이고 값이 true 인 행 무시
 */

function doGet(e) {
  try {
    var sheetName = (e && e.parameter && e.parameter.sheet) ? e.parameter.sheet : null;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var result = { ok: true, sheets: {} };

    if (sheetName) {
      var sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        return jsonResponse({ ok: false, error: 'Sheet not found: ' + sheetName });
      }
      result.sheets[sheetName] = parseSheet(sheet);
    } else {
      var sheets = ss.getSheets();
      for (var i = 0; i < sheets.length; i++) {
        var s = sheets[i];
        var name = s.getName();
        // 시트명이 '#' 으로 시작하면 무시
        if (name.charAt(0) === '#') continue;
        result.sheets[name] = parseSheet(s);
      }
    }

    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

/**
 * 시트 하나를 파싱하여 { columns, types, rows } 형태로 반환.
 */
function parseSheet(sheet) {
  var range = sheet.getDataRange();
  var values = range.getValues();
  if (values.length < 3) {
    return { columns: [], types: [], rows: [] };
  }

  // values[0] = 주석 행 (무시)
  var headerRow = values[1]; // 컬럼명
  var typeRow   = values[2]; // 데이터형

  // 사용할 컬럼 인덱스 결정 (# 으로 시작하는 컬럼 제외)
  var useColIdx = [];
  var columns = [];
  var types = [];
  for (var c = 0; c < headerRow.length; c++) {
    var col = String(headerRow[c] || '').trim();
    if (!col) continue;
    if (col.charAt(0) === '#' && col !== '#IGNORE_ROW') continue;
    if (col === '#IGNORE_ROW') continue; // 행 무시 마커는 데이터로 노출하지 않음
    useColIdx.push(c);
    columns.push(col);
    types.push(String(typeRow[c] || 'string').trim());
  }

  // #IGNORE_ROW 컬럼 위치 (있으면 사용)
  var ignoreColIdx = -1;
  for (var k = 0; k < headerRow.length; k++) {
    if (String(headerRow[k] || '').trim() === '#IGNORE_ROW') {
      ignoreColIdx = k;
      break;
    }
  }

  var rows = [];
  for (var r = 3; r < values.length; r++) {
    var raw = values[r];

    // 빈 행 스킵
    if (isRowEmpty(raw)) continue;

    // #IGNORE_ROW 처리
    if (ignoreColIdx >= 0) {
      var flag = raw[ignoreColIdx];
      if (flag === true || String(flag).toLowerCase() === 'true') continue;
    }

    var obj = {};
    for (var i = 0; i < useColIdx.length; i++) {
      var idx = useColIdx[i];
      obj[columns[i]] = castValue(raw[idx], types[i]);
    }
    rows.push(obj);
  }

  return { columns: columns, types: types, rows: rows };
}

/**
 * 데이터형 문자열에 맞춰 값을 변환.
 *  - int / long  → 정수
 *  - float       → 실수
 *  - bool        → boolean
 *  - enum:Type   → 원본 문자열 유지 (클라이언트가 enum 매핑)
 *  - string / 그 외 → 문자열
 */
function castValue(value, type) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  var t = String(type || '').toLowerCase();
  if (t === 'int' || t === 'long') {
    var n = Number(value);
    return isNaN(n) ? null : Math.trunc(n);
  }
  if (t === 'float' || t === 'double' || t === 'number') {
    var f = Number(value);
    return isNaN(f) ? null : f;
  }
  if (t === 'bool' || t === 'boolean') {
    if (value === true || value === false) return value;
    var s = String(value).toLowerCase().trim();
    return s === 'true' || s === '1' || s === 'y' || s === 'yes';
  }
  // enum:* 또는 string 또는 미정의 → 문자열로 보존
  return String(value);
}

function isRowEmpty(row) {
  for (var i = 0; i < row.length; i++) {
    if (row[i] !== '' && row[i] !== null && row[i] !== undefined) return false;
  }
  return true;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
