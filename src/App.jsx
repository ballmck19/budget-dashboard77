/*
<!-- Chosen Palette: Professional Blues, Emeralds, and 18 Distinct Category Colors. Sidebar uses deep slate. -->
<!-- Application Structure Plan: Full Dashboard Layout with Sidebar Navigation. 
     - View 1: Overview.
     - View 2: Vessel Summary (Total budget vs actual, with GL & Tx drill-down).
     - View 3: Yearly Summary (12-Month Matrix).
     - View 4: Data Sources. -->
<!-- FIX: Vessel Name filter now strictly follows the selected Company and Budget upload records. -->
<!-- FIX: Strict File Date Filtering. Rows inside a file that do not match the uploaded tab's month are completely dropped/ignored. -->
<!-- FIX: Firestore Resource Exhausted Error. Using LZString compression for massive chunk sizes. -->
<!-- FEATURE: Added Authentication/Role system (Admin & Viewer) with Login Screen. -->
<!-- FEATURE: Added Super Admin role (recovery password) with the ability to dynamically update Admin and Viewer passwords. -->
<!-- FIX: Changed Firestore path to 'public/data' so all shared users (Admin/Viewer) can persist and see the exact same uploaded data across devices/refreshes. -->
<!-- OPTIMIZE: Fully Responsive UI for 14-inch Laptops and Mobile Devices (e.g. iPhone 13). Replaced sidebar with Bottom Nav on mobile, optimized table paddings, and enabled horizontal scrolling for large data grids. -->
<!-- FIX: Handled 'auth/custom-token-mismatch' error by falling back to anonymous sign-in when external Firebase configs are used inside the Canvas environment. -->
<!-- FIX: Solved layout width issue on 14-inch screens by making the Data Upload container span full width. -->
<!-- FIX: Fixed data disappearing after refresh by wrapping LZString compression with Base64 encoding to prevent Firestore UTF-8 string corruption. -->
<!-- FIX: Added defensive programming (try-catch, array bounds checking) to prevent crashes on invalid CSV uploads. -->
*/

import React, { useState, useMemo, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot, collection, getDocs, deleteDoc } from 'firebase/firestore';

// --- FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "AIzaSyAdn_Ou2JFnG_qWTgA4gR4tGJNc1_Uonfk",
  authDomain: "budget-control-ae18b.firebaseapp.com",
  projectId: "budget-control-ae18b",
  storageBucket: "budget-control-ae18b.firebasestorage.app",
  messagingSenderId: "1083638785587",
  appId: "1:1083638785587:web:b00dabdda1495834512546",
  measurementId: "G-NTED0K63QT"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'budget-control-app';

// --- Simple LZW Compression ---
const LZString = {
    compress: function(uncompressed) {
        if (uncompressed == null) return "";
        let i, value, context_dictionary= {}, context_dictionaryToCreate= {}, context_c="", context_wc="", context_w="", context_enlargeIn= 2, context_dictSize= 3, context_numBits= 2, context_data=[], context_data_val=0, context_data_position=0, ii;
        for (i = 0; i < uncompressed.length; i += 1) {
            context_c = uncompressed.charAt(i);
            if (!Object.prototype.hasOwnProperty.call(context_dictionary, context_c)) {
                context_dictionary[context_c] = context_dictSize++;
                context_dictionaryToCreate[context_c] = true;
            }
            context_wc = context_w + context_c;
            if (Object.prototype.hasOwnProperty.call(context_dictionary, context_wc)) {
                context_w = context_wc;
            } else {
                if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
                    if (context_w.charCodeAt(0) < 256) {
                        for (ii = 0; ii < context_numBits; ii++) {
                            context_data_val = (context_data_val << 1);
                            if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                        }
                        value = context_w.charCodeAt(0);
                        for (ii = 0; ii < 8; ii++) {
                            context_data_val = (context_data_val << 1) | (value & 1);
                            if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                            value = value >> 1;
                        }
                    } else {
                        value = 1;
                        for (ii = 0; ii < context_numBits; ii++) {
                            context_data_val = (context_data_val << 1) | value;
                            if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                            value = 0;
                        }
                        value = context_w.charCodeAt(0);
                        for (ii = 0; ii < 16; ii++) {
                            context_data_val = (context_data_val << 1) | (value & 1);
                            if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                            value = value >> 1;
                        }
                    }
                    context_enlargeIn--;
                    if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
                    delete context_dictionaryToCreate[context_w];
                } else {
                    value = context_dictionary[context_w];
                    for (ii = 0; ii < context_numBits; ii++) {
                        context_data_val = (context_data_val << 1) | (value & 1);
                        if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                        value = value >> 1;
                    }
                }
                context_enlargeIn--;
                if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
                context_dictionary[context_wc] = context_dictSize++;
                context_w = String(context_c);
            }
        }
        if (context_w !== "") {
            if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
                if (context_w.charCodeAt(0) < 256) {
                    for (ii = 0; ii < context_numBits; ii++) {
                        context_data_val = (context_data_val << 1);
                        if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                    }
                    value = context_w.charCodeAt(0);
                    for (ii = 0; ii < 8; ii++) {
                        context_data_val = (context_data_val << 1) | (value & 1);
                        if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                        value = value >> 1;
                    }
                } else {
                    value = 1;
                    for (ii = 0; ii < context_numBits; ii++) {
                        context_data_val = (context_data_val << 1) | value;
                        if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                        value = 0;
                    }
                    value = context_w.charCodeAt(0);
                    for (ii = 0; ii < 16; ii++) {
                        context_data_val = (context_data_val << 1) | (value & 1);
                        if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                        value = value >> 1;
                    }
                }
                context_enlargeIn--;
                if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
                delete context_dictionaryToCreate[context_w];
            } else {
                value = context_dictionary[context_w];
                for (ii = 0; ii < context_numBits; ii++) {
                    context_data_val = (context_data_val << 1) | (value & 1);
                    if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
                    value = value >> 1;
                }
            }
            context_enlargeIn--;
            if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
        }
        value = 2;
        for (ii = 0; ii < context_numBits; ii++) {
            context_data_val = (context_data_val << 1) | (value & 1);
            if (context_data_position == 15) { context_data_position = 0; context_data.push(String.fromCharCode(context_data_val)); context_data_val = 0; } else { context_data_position++; }
            value = value >> 1;
        }
        while (true) {
            context_data_val = (context_data_val << 1);
            if (context_data_position == 15) { context_data.push(String.fromCharCode(context_data_val)); break; }
            else context_data_position++;
        }
        return context_data.join('');
    },
    decompress: function(compressed) {
        if (compressed == null) return "";
        if (compressed == "") return null;
        let dictionary = [], next, enlargeIn = 4, dictSize = 4, numBits = 3, entry = "", result = [], i, w, bits, resb, maxpower, power, c, data = {val:compressed.charCodeAt(0), position:32768, index:1};
        for (i = 0; i < 3; i += 1) dictionary[i] = i;
        bits = 0; maxpower = Math.pow(2,2); power=1;
        while (power != maxpower) {
            resb = data.val & data.position;
            data.position >>= 1;
            if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
            bits |= (resb>0 ? 1 : 0) * power;
            power <<= 1;
        }
        switch (next = bits) {
            case 0:
                bits = 0; maxpower = Math.pow(2,8); power=1;
                while (power != maxpower) {
                    resb = data.val & data.position;
                    data.position >>= 1;
                    if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
                    bits |= (resb>0 ? 1 : 0) * power;
                    power <<= 1;
                }
                c = String.fromCharCode(bits);
                break;
            case 1:
                bits = 0; maxpower = Math.pow(2,16); power=1;
                while (power != maxpower) {
                    resb = data.val & data.position;
                    data.position >>= 1;
                    if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
                    bits |= (resb>0 ? 1 : 0) * power;
                    power <<= 1;
                }
                c = String.fromCharCode(bits);
                break;
            case 2: return "";
        }
        dictionary[3] = c; w = c; result.push(c);
        while (true) {
            if (data.index > compressed.length) return "";
            bits = 0; maxpower = Math.pow(2,numBits); power=1;
            while (power != maxpower) {
                resb = data.val & data.position;
                data.position >>= 1;
                if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
                bits |= (resb>0 ? 1 : 0) * power;
                power <<= 1;
            }
            switch (c = bits) {
                case 0:
                    bits = 0; maxpower = Math.pow(2,8); power=1;
                    while (power != maxpower) {
                        resb = data.val & data.position;
                        data.position >>= 1;
                        if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
                        bits |= (resb>0 ? 1 : 0) * power;
                        power <<= 1;
                    }
                    dictionary[dictSize++] = String.fromCharCode(bits);
                    c = dictSize-1;
                    enlargeIn--;
                    break;
                case 1:
                    bits = 0; maxpower = Math.pow(2,16); power=1;
                    while (power != maxpower) {
                        resb = data.val & data.position;
                        data.position >>= 1;
                        if (data.position == 0) { data.position = 32768; data.val = compressed.charCodeAt(data.index++); }
                        bits |= (resb>0 ? 1 : 0) * power;
                        power <<= 1;
                    }
                    dictionary[dictSize++] = String.fromCharCode(bits);
                    c = dictSize-1;
                    enlargeIn--;
                    break;
                case 2: return result.join('');
            }
            if (enlargeIn == 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
            if (dictionary[c]) { entry = dictionary[c]; } else { if (c === dictSize) { entry = w + w.charAt(0); } else { return null; } }
            result.push(entry);
            dictionary[dictSize++] = w + entry.charAt(0);
            enlargeIn--;
            if (enlargeIn == 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
            w = entry;
        }
    }
};

// --- FORMATTERS & HELPERS ---
const formatNumber = (num) => new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num || 0);
const formatInt = (num) => new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 }).format(num || 0);

const formatYAxis = (num) => {
    if (!num || isNaN(num)) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return formatInt(num);
};

const normalizeGL = (gl) => String(gl || '').trim().replace(/^0+(?=\d)/, '');

const getVal = (row, keys) => {
    if (!row || typeof row !== 'object') return '';
    const rowKeys = Object.keys(row);
    for (let k of keys) {
        const exactKey = rowKeys.find(rk => rk.toLowerCase().trim() === k.toLowerCase().trim());
        if (exactKey && row[exactKey] !== undefined && row[exactKey] !== null && row[exactKey] !== '') {
            return String(row[exactKey]).trim();
        }
    }
    return '';
};

// --- 18 CATEGORIES ---
const CATEGORIES_18 = [
  "01 - DIRECT LABOR AND WELFARE", "02 - COST OF FUEL", "03 - MAINTENANCE", "04 - COST OF RENTAL",
  "05 - COST OF GOODS SOLD", "06 - COST OF RAW MATERIAL", "07 - SUBCONTRACT COSTS-SHIP BUILDING&REPAIR",
  "08 - PORT CHARGE", "09 - LIFTING ON/OFF", "10 - COST OF OPERATING", "11 - COST OF INSURANCE",
  "12 - COST OF UTILITY", "13 - COST OF CHARGE&FEE", "14 - COST FROM RELATED PARTY",
  "15 - COST OF TRAVELLING", "16 - COST EXPRESS WAY FOR GOODS DELIVERY",
  "17 - COST OF SECURITY EXPENSES", "18 - COST OF TESTING"
];

const COLORS_18 = [
  '#2563EB', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899', 
  '#06B6D4', '#F97316', '#14B8A6', '#84CC16', '#6366F1', '#D946EF', 
  '#3B82F6', '#F43F5E', '#EAB308', '#0EA5E9', '#A855F7', '#34D399'
];

const MONTHS = [
  { value: '0', label: 'January', short: 'Jan' }, { value: '1', label: 'February', short: 'Feb' }, { value: '2', label: 'March', short: 'Mar' },
  { value: '3', label: 'April', short: 'Apr' }, { value: '4', label: 'May', short: 'May' }, { value: '5', label: 'June', short: 'Jun' },
  { value: '6', label: 'July', short: 'Jul' }, { value: '7', label: 'August', short: 'Aug' }, { value: '8', label: 'September', short: 'Sep' },
  { value: '9', label: 'October', short: 'Oct' }, { value: '10', label: 'November', short: 'Nov' }, { value: '11', label: 'December', short: 'Dec' }
];

const BUDGET_MONTH_COLS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const parseCSV = (str) => {
  if (!str) return [];
  const cleanStr = str.replace(/^\uFEFF/, ''); 
  const firstLine = cleanStr.slice(0, cleanStr.indexOf('\n') > -1 ? cleanStr.indexOf('\n') : cleanStr.length);
  const commas = (firstLine.match(/,/g) || []).length;
  const tabs = (firstLine.match(/\t/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  let sep = ',';
  if (tabs > commas && tabs > semis) sep = '\t';
  else if (semis > commas && semis > tabs) sep = ';';
  const arr = [];
  let quote = false;
  let row = [], col = '';
  for (let c = 0; c < cleanStr.length; c++) {
    let cc = cleanStr[c], nc = cleanStr[c+1];
    if (cc === '"' && quote && nc === '"') { col += cc; ++c; continue; }
    if (cc === '"') { quote = !quote; continue; }
    if (cc === sep && !quote) { row.push(col); col = ''; continue; }
    if (cc === '\n' && !quote) {
      if (col.endsWith('\r')) col = col.slice(0, -1);
      row.push(col); arr.push(row); col = ''; row = []; continue; 
    }
    if (cc === '\r' && !quote) continue;
    col += cc;
  }
  if (col || row.length) { row.push(col); arr.push(row); }
  return arr;
};

const csvToObject = (str) => {
  const parsed = parseCSV(str);
  if (!parsed || parsed.length === 0) return [];
  const [headers, ...rows] = parsed;
  if (!headers) return [];
  const cleanHeaders = headers.map(h => String(h || '').replace(/^["']|["']$/g, '').trim());
  return rows.filter(r => r.length > 0 && r.some(val => val)).map(row => {
    return cleanHeaders.reduce((acc, h, i) => {
      acc[h] = row[i] ? String(row[i]).replace(/^["']|["']$/g, '').trim() : '';
      return acc;
    }, {});
  });
};

const parseAmount = (valStr) => {
  if (!valStr) return 0;
  const cleanStr = String(valStr).replace(/,/g, '').replace(/"/g, '');
  const val = parseFloat(cleanStr);
  return isNaN(val) ? 0 : val;
};

const normalizeDate = (dateStr) => {
  if (!dateStr) return '';
  const s = String(dateStr).trim();
  let day, month, year;
  
  let p = [];
  if (s.includes('.')) p = s.split('.');
  else if (s.includes('/')) p = s.split('/');
  else if (s.includes('-')) p = s.split('-');

  if (p.length === 3) {
      if (p[0].length === 4) {
          [year, month, day] = p; 
      } else if (p[2].length === 4) {
          if (parseInt(p[0], 10) > 12) {
              [day, month, year] = p; 
          } else if (parseInt(p[1], 10) > 12) {
              [month, day, year] = p; 
          } else {
              [day, month, year] = p; 
          }
      } else {
          [day, month, year] = p;
      }
  }

  if (!day || !month || !year) return s;
  let y = parseInt(year, 10);
  if (y > 2400) y -= 543;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
};

const extractVessel = (row) => {
  const sloc = getVal(row, ['SLoc', 'Storage Location', 'Storage Loc']);
  const tracking = getVal(row, ['TrackingNo', 'Req. Tracking Number', 'Tracking No.', 'Tracking Number', 'Tracking No']);
  if (tracking && sloc && tracking.toUpperCase() !== sloc.toUpperCase()) return `${tracking} [${sloc}]`.toUpperCase(); 
  if (tracking) return tracking.toUpperCase();
  if (sloc) return sloc.toUpperCase();
  return ''; 
};

const fallbackMapGLToCategory = (glAcctText, shortText = '') => {
  if (!glAcctText) return '99 - OTHER DEPT / UNMAPPED GL';
  const upperGL = String(glAcctText).toUpperCase();
  for (const cat of CATEGORIES_18) {
    if (upperGL.includes(cat.split(' - ')[1]) || upperGL.startsWith(cat.split(' - ')[0])) return cat;
  }
  const prefix = upperGL.substring(0, 3);
  if (prefix === '505') return '01 - DIRECT LABOR AND WELFARE';
  if (prefix === '504') return '02 - COST OF FUEL';
  if (prefix === '508') return '03 - MAINTENANCE';
  if (prefix === '509') return '04 - COST OF RENTAL';
  if (prefix === '514') return '05 - COST OF GOODS SOLD';
  if (prefix === '502') return '06 - COST OF RAW MATERIAL';
  if (prefix === '510') return '08 - PORT CHARGE'; 
  if (prefix === '515' || prefix === '517') return '10 - COST OF OPERATING';
  if (prefix === '520') return '14 - COST FROM RELATED PARTY';
  if (prefix === '506') return '15 - COST OF TRAVELLING';
  return '99 - OTHER DEPT / UNMAPPED GL';
};

// --- UI Components ---

// --- LOGIN SCREEN ---
const LoginScreen = ({ onLogin, adminPwd, viewerPwd }) => {
    const [pwd, setPwd] = useState('');
    const [err, setErr] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        if (pwd === 'monchaikhankaew') {
            onLogin('superadmin');
        } else if (pwd === adminPwd) {
            onLogin('admin');
        } else if (pwd === viewerPwd) {
            onLogin('viewer');
        } else {
            setErr('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        }
    };

    return (
        <div className="fixed inset-0 w-full h-screen bg-slate-100 flex items-center justify-center p-4 overflow-y-auto z-[9999]">
            <div className="bg-white rounded-[1.5rem] sm:rounded-[2rem] shadow-2xl p-6 sm:p-8 w-full sm:w-3/4 md:w-1/2 lg:w-1/3 xl:w-1/4 border border-slate-200 m-auto">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-3xl sm:text-4xl mx-auto mb-4 sm:mb-6 shadow-sm">🔒</div>
                <h2 className="text-xl sm:text-2xl font-black text-center text-slate-800 mb-2">Operation Budget</h2>
                <p className="text-center text-slate-500 mb-6 sm:mb-8 font-medium text-xs sm:text-sm">กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบ</p>
                <form onSubmit={handleLogin} className="flex flex-col gap-4">
                    <div>
                        <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="รหัสผ่าน..." className="w-full px-4 py-3 sm:py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-center text-base sm:text-lg font-bold tracking-widest" />
                    </div>
                    {err && <div className="text-rose-500 text-[10px] sm:text-xs font-bold text-center bg-rose-50 p-2 rounded-lg">{err}</div>}
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-3 sm:py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all active:scale-95 mt-1 sm:mt-2 text-sm sm:text-base">เข้าสู่ระบบ</button>
                </form>
            </div>
        </div>
    );
};

const FilterDropdown = ({ icon, value, onChange, options, label }) => (
  <div className="relative flex items-center bg-white border border-gray-200 hover:border-blue-400 shadow-sm rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 w-full flex-1 min-w-[120px] sm:min-w-[140px] transition-colors">
    <span className="text-gray-400 mr-2 text-sm sm:text-lg shrink-0">{icon}</span>
    <div className="flex flex-col w-full overflow-hidden">
      <span className="text-[9px] sm:text-[10px] text-gray-500 font-bold uppercase tracking-wider leading-none mb-1">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer w-full appearance-none leading-tight truncate">
        {(options || []).map((opt, i) => <option key={opt.value || i} value={opt.value}>{opt.label}</option>)}
      </select>
    </div>
  </div>
);

const MultiSelectDropdown = ({ icon, label, options, selectedValues, onChange, placeholder = 'All Selected' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const handleToggle = (val) => {
    if ((selectedValues || []).includes(String(val))) onChange((selectedValues || []).filter(v => v !== String(val)));
    else onChange([...(selectedValues || []), String(val)]);
  };
  const displayText = (selectedValues || []).length === 0 ? placeholder : (selectedValues || []).length === 1 ? String((options || []).find(o => String(o.value) === String((selectedValues || [])[0]))?.label || (selectedValues || [])[0]) : `${(selectedValues || []).length} Selected`;
  return (
    <div className="relative flex items-center bg-white border border-gray-200 hover:border-blue-400 shadow-sm rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 w-full flex-1 min-w-[140px] sm:min-w-[160px] transition-colors">
      <span className="text-gray-400 mr-2 text-sm sm:text-lg shrink-0">{icon}</span>
      <div className="flex flex-col w-full cursor-pointer overflow-hidden" onClick={() => setIsOpen(!isOpen)}>
        <span className="text-[9px] sm:text-[10px] text-gray-500 font-bold uppercase tracking-wider leading-none mb-1">{label}</span>
        <div className="bg-transparent text-xs sm:text-sm font-semibold text-gray-800 truncate pr-4">{displayText}</div>
      </div>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setIsOpen(false)}></div>
          <div className="absolute top-full left-0 mt-2 w-full sm:w-64 bg-white border border-gray-200 shadow-2xl rounded-2xl z-[70] flex flex-col max-h-64 sm:max-h-80">
            <div className="p-2 sm:p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
              <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase">กรองข้อมูล</span>
              {(selectedValues || []).length > 0 && <button onClick={(e) => { e.stopPropagation(); onChange([]); }} className="text-[9px] sm:text-[10px] font-bold text-red-600 hover:text-red-800 px-2 py-1 bg-red-50 rounded transition-colors">ล้างออก</button>}
            </div>
            <div className="overflow-y-auto p-1 flex-1 custom-scrollbar">
              {(options || []).length > 0 ? (options || []).map((opt, i) => (
                <label key={i} className="flex items-start px-2 sm:px-3 py-2 hover:bg-blue-50 cursor-pointer rounded-xl text-xs sm:text-sm text-gray-700 transition-colors">
                  <input type="checkbox" className="mt-0.5 mr-2 sm:mr-3 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shadow-sm" checked={(selectedValues || []).includes(String(opt.value))} onChange={() => handleToggle(opt.value)} />
                  <span className="truncate leading-tight font-medium">{String(opt.label || '-')}</span>
                </label>
              )) : <div className="p-4 text-center text-xs text-gray-400 font-medium italic">ไม่มีข้อมูลให้เลือก</div>}
            </div>
          </div>
        </>
      )}
      <span className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-gray-400 text-[8px] sm:text-[10px] pointer-events-none">▼</span>
    </div>
  );
};

const MonthlyUploadBox = ({ title, icon, colorTheme, uploads, onAdd, onRemove, onUpload, type, onCompanyChange, currentMonth }) => {
  const themes = {
    indigo: { text: 'text-indigo-600', border: 'border-indigo-300', bg: 'bg-indigo-50 hover:bg-indigo-100', iconBg: 'bg-indigo-100' },
    green: { text: 'text-emerald-600', border: 'border-emerald-300', bg: 'bg-emerald-50 hover:bg-emerald-100', iconBg: 'bg-emerald-100' },
    blue: { text: 'text-blue-600', border: 'border-blue-300', bg: 'bg-blue-50 hover:bg-blue-100', iconBg: 'bg-blue-100' }
  };
  const th = themes[colorTheme];
  const monthUploads = (uploads || []).filter(u => String(u.month) === String(currentMonth));
  return (
    <div className={`flex flex-col gap-2 sm:gap-3 border shadow-sm p-3 sm:p-5 rounded-2xl bg-white relative overflow-hidden`}>
      <div className={`absolute top-0 left-0 w-1.5 h-full ${th.iconBg}`}></div>
      <div className="flex justify-between items-center mb-1 pl-2 sm:pl-3">
        <h3 className={`text-xs sm:text-sm font-black ${th.text} uppercase tracking-wider flex items-center gap-2`}>
          <span className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center ${th.iconBg}`}>{icon}</span> {title}
        </h3>
        <button onClick={() => onAdd(currentMonth)} className="text-[9px] sm:text-[11px] font-bold text-gray-500 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-all shadow-sm active:scale-95">+ Add File</button>
      </div>
      {monthUploads.map((item) => (
        <div key={item.id} className={`flex flex-col gap-2 p-2.5 sm:p-4 rounded-xl border border-dashed transition-all ${item.name ? `border-solid ${th.border} bg-slate-50/50 shadow-sm` : 'border-gray-300 bg-gray-50 hover:bg-gray-100 cursor-pointer'}`}>
          <div className="flex gap-2 items-center">
            <label className="flex-1 flex items-center gap-2 sm:gap-3 cursor-pointer w-full group">
              <div className={`p-2 rounded-lg text-xs sm:text-base ${item.name ? th.bg : 'bg-gray-200 text-gray-500 group-hover:bg-gray-300 transition-colors'}`}>📄</div>
              <div className="flex flex-col w-full overflow-hidden">
                <span className={`text-xs sm:text-sm font-bold truncate ${item.name ? 'text-gray-800' : 'text-gray-500'}`}>{item.name ? String(item.name) : `คลิกอัปโหลด ${type}`}</span>
                {item.name ? (
                  <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
                     <span className="text-[9px] sm:text-[10px] text-emerald-600 font-bold flex items-center gap-1">✅ Saved in Cloud</span>
                     <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium">• {(item.data || []).length} records</span>
                  </div>
                ) : (
                  <span className="text-[9px] sm:text-[11px] text-gray-400 font-medium italic">ยังไม่มีข้อมูลในเดือนนี้</span>
                )}
              </div>
              <input type="file" accept=".csv" className="hidden" onChange={(e) => onUpload(e, type, item.id)} />
            </label>
            {item.name && <button onClick={() => onRemove(item.id, currentMonth, type)} className="p-1.5 sm:p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0 text-xs sm:text-base" title="ลบไฟล์นี้">✕</button>}
          </div>
          {type === 'BUDGET' && item.name && (
            <div className="flex items-center gap-2 mt-1 sm:mt-2 bg-white p-2 sm:p-2.5 rounded-lg border border-gray-200 shadow-sm">
              <span className="text-[9px] sm:text-[10px] text-gray-500 font-bold uppercase shrink-0">Company:</span>
              <input type="text" value={item.company || ''} onChange={(e) => onCompanyChange && onCompanyChange(item.id, e.target.value)} placeholder="ระบุชื่อ Company..." className="flex-1 bg-transparent text-gray-800 text-xs sm:text-sm font-bold focus:outline-none placeholder-gray-300" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const TransactionTable = ({ items, toggleExclude, borderColor = "border-indigo-300", readOnly = false }) => {
  if (!items || items.length === 0) return <div className="p-3 sm:p-4 pl-4 sm:pl-10 text-gray-400 italic text-[10px] sm:text-xs flex items-center gap-2"><span className="text-emerald-500 text-sm sm:text-base">💰</span> ไม่มีรายการเบิกจ่ายจริงในรหัสบัญชีนี้ (งบยังคงเหลือเต็มจำนวน)</div>;
  return (
    <div className={`pl-2 sm:pl-10 pr-2 sm:pr-6 py-2 sm:py-3 border-l-[2px] sm:border-l-[3px] ${borderColor} ml-3 sm:ml-6 mb-2 mt-1 overflow-x-auto custom-scrollbar`}>
      <table className="w-full text-left bg-white rounded-lg overflow-hidden border border-slate-200 shadow-sm min-w-[550px] sm:min-w-[800px]">
        <thead>
          <tr className="text-[9px] sm:text-[10px] text-slate-500 border-b border-slate-200 bg-slate-50 uppercase tracking-wider">
            <th className="p-2 sm:p-3 font-bold w-10 sm:w-12 text-center">Type</th>
            <th className="p-2 sm:p-3 font-bold w-16 sm:w-20">Date</th>
            <th className="p-2 sm:p-3 font-bold w-24 sm:w-32">Location / Vessel</th>
            <th className="p-2 sm:p-3 font-bold w-20 sm:w-24">Doc No.</th>
            <th className="p-2 sm:p-3 font-bold">Description</th>
            <th className="p-2 sm:p-3 font-bold w-24 sm:w-32">Req. By</th>
            <th className="p-2 sm:p-3 font-bold text-right w-24 sm:w-32">Amount</th>
            {!readOnly && <th className="p-2 sm:p-3 font-bold text-center w-10 sm:w-12">Act</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {(items || []).map((item, i) => (
            <tr key={item.id || i} className={`text-[10px] sm:text-xs transition-colors ${item.isExcluded ? 'bg-red-50/50' : 'hover:bg-slate-50 text-slate-700'}`}>
              <td className={`p-2 sm:p-3 text-center font-bold ${item.isExcluded ? 'text-slate-400 line-through' : 'text-slate-500'}`}>{String(item.type || '')}</td>
              <td className={`p-2 sm:p-3 whitespace-nowrap ${item.isExcluded ? 'text-slate-400 line-through' : ''}`}>{String(item.dateStr || '')}</td>
              <td className={`p-2 sm:p-3 ${item.isExcluded ? 'opacity-50' : ''}`}><div className="font-bold text-slate-800">{String(item.vessel || '')}</div>{item.rawVesselOriginal !== item.vessel && <div className="text-[8px] sm:text-[9px] text-amber-600 font-mono mt-0.5 flex items-center gap-1 leading-none"><span>←</span> {String(item.rawVesselOriginal || '')}</div>}</td>
              <td className={`p-2 sm:p-3 font-mono font-bold tracking-tight whitespace-nowrap ${item.isExcluded ? 'text-slate-400 line-through' : 'text-blue-600'}`}>{String(item.tracking || '')}{item.refPr && <div className="text-[8px] sm:text-[9px] text-slate-400 font-normal mt-0.5" title="Reference PR">Ref PR: {String(item.refPr)}</div>}</td>
              <td className={`p-2 sm:p-3 ${item.isExcluded ? 'text-slate-400 line-through' : 'text-slate-800'}`}><div className="font-medium leading-snug">{String(item.text || '')}</div><div className="text-[8px] sm:text-[9px] text-slate-400 font-mono mt-1">GL: {String(item.glCode || '')}</div></td>
              <td className={`p-2 sm:p-3 truncate max-w-[100px] sm:max-w-[120px] ${item.isExcluded ? 'text-slate-400 line-through' : 'text-slate-500'}`} title={String(item.reqBy || '')}>{String(item.reqBy || '-')}</td>
              <td className={`p-2 sm:p-3 text-right whitespace-nowrap ${item.isExcluded ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                  {item.currency && item.currency !== 'THB' ? (
                      <div className="flex flex-col items-end leading-tight">
                          <span className="font-black text-[11px] sm:text-[13px]">{formatNumber(item.amount)}</span>
                          <span className={`text-[8px] sm:text-[9px] font-mono mt-0.5 ${item.exRate === 0 ? 'text-rose-500 font-bold bg-rose-50 px-1 rounded' : 'text-amber-600'}`}>
                              {formatNumber(item.originalAmount)} {item.currency} (x{item.exRate || 0})
                          </span>
                      </div>
                  ) : (
                      <span className="font-black text-[11px] sm:text-[13px]">{formatNumber(item.amount)}</span>
                  )}
              </td>
              {!readOnly && (
                  <td className="p-2 sm:p-3 text-center"><button onClick={(e) => toggleExclude(e, item.id)} className={`p-1.5 rounded transition-all hover:scale-110 active:scale-95 ${item.isExcluded ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500'}`}>{item.isExcluded ? '↩️' : '🚫'}</button></td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const BarChart = ({ data, xAxisKey, bar1Key, bar2Key, bar1Color = "bg-blue-500", bar2Color = "bg-emerald-500", title }) => {
    if (!data || data.length === 0) return null;
    
    // Protect against Math.max(-Infinity) when data array is completely empty of valid values
    const maxVal = Math.max(...data.map(d => Math.max(d[bar1Key] || 0, d[bar2Key] || 0)), 1) || 1;
    
    return (
        <div className="w-full flex flex-col bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 mt-4 mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="font-black text-slate-800 text-sm sm:text-lg">{title}</h3>
                <div className="flex gap-4 text-[10px] sm:text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                    <div className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded-sm ${bar1Color}`}></span> Budget</div>
                    <div className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded-sm ${bar2Color}`}></span> Actual</div>
                </div>
            </div>
            
            <div className="flex h-64 sm:h-80 w-full">
                {/* Y-Axis */}
                <div className="flex flex-col justify-between items-end pr-2 sm:pr-4 py-6 border-r-2 border-slate-200 text-[9px] sm:text-xs font-bold text-slate-400 min-w-[40px] sm:min-w-[60px]">
                    <span>{formatYAxis(maxVal)}</span>
                    <span>{formatYAxis(maxVal * 0.75)}</span>
                    <span>{formatYAxis(maxVal * 0.5)}</span>
                    <span>{formatYAxis(maxVal * 0.25)}</span>
                    <span>0</span>
                </div>
                
                {/* Chart Area */}
                <div className="flex-1 flex items-end justify-around relative px-1 sm:px-2 pb-6 pt-4 overflow-x-auto custom-scrollbar">
                    {/* Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between py-6 pointer-events-none z-0">
                        {[1, 0.75, 0.5, 0.25, 0].map((tick, i) => (
                            <div key={`grid-${i}`} className="w-full border-t border-slate-100 border-dashed"></div>
                        ))}
                    </div>
                    
                    {/* Bars */}
                    {data.map((d, i) => {
                        const h1 = ((d[bar1Key] || 0) / maxVal) * 100;
                        const h2 = ((d[bar2Key] || 0) / maxVal) * 100;
                        const pUsed = d[bar1Key] > 0 ? ((d[bar2Key] || 0) / d[bar1Key]) * 100 : (d[bar2Key] > 0 ? 100 : 0);

                        return (
                            <div key={`bar-${i}`} className="flex flex-col justify-end items-center h-full z-10 group relative min-w-[45px] sm:min-w-[60px] flex-1 px-0.5 sm:px-1">
                                {/* Tooltip */}
                                <div className="absolute bottom-full mb-6 hidden group-hover:flex flex-col bg-slate-800 text-white text-[9px] sm:text-xs p-2 rounded-xl shadow-2xl whitespace-nowrap z-50 pointer-events-none border border-slate-600">
                                    <span className="font-black border-b border-slate-600 pb-1 mb-1">{d[xAxisKey]}</span>
                                    <span className="text-blue-300">Bgt: {formatNumber(d[bar1Key])}</span>
                                    <span className="text-emerald-300">Act: {formatNumber(d[bar2Key])}</span>
                                    <span className="text-amber-300 mt-1 pt-1 border-t border-slate-600">% Used: {pUsed.toFixed(1)}%</span>
                                </div>
                                
                                <div className="flex items-end gap-1 w-full justify-center h-full pt-6">
                                    {/* Bar 1 (Budget) */}
                                    <div className="relative w-1/2 max-w-[20px] sm:max-w-[28px] h-full flex flex-col justify-end items-center">
                                        {/* Text Above */}
                                        {d[bar1Key] > 0 && (
                                            <span className="absolute bottom-full mb-1 text-[7px] sm:text-[9px] font-black text-blue-500 tracking-tighter opacity-80 group-hover:opacity-100 transition-opacity">
                                                {formatYAxis(d[bar1Key])}
                                            </span>
                                        )}
                                        {/* Bar Div */}
                                        <div className={`w-full ${bar1Color} rounded-t-md transition-all duration-500 ease-out hover:brightness-110 shadow-sm flex flex-col justify-start items-center overflow-hidden pt-1.5`} style={{ height: `${Math.max(h1, 0.5)}%` }}>
                                            {/* Text Inside */}
                                            {h1 > 12 && <span className="text-[6px] sm:text-[8px] text-white/90 font-black leading-none truncate w-full text-center px-0.5">BGT</span>}
                                        </div>
                                    </div>

                                    {/* Bar 2 (Actual) */}
                                    <div className="relative w-1/2 max-w-[20px] sm:max-w-[28px] h-full flex flex-col justify-end items-center">
                                        {/* Text Above */}
                                        {d[bar2Key] > 0 && (
                                            <span className="absolute bottom-full mb-1 text-[7px] sm:text-[9px] font-black text-emerald-600 tracking-tighter opacity-80 group-hover:opacity-100 transition-opacity">
                                                {formatYAxis(d[bar2Key])}
                                            </span>
                                        )}
                                        {/* Bar Div */}
                                        <div className={`w-full ${bar2Color} rounded-t-md transition-all duration-500 ease-out hover:brightness-110 shadow-sm flex flex-col justify-start items-center overflow-hidden pt-1.5`} style={{ height: `${Math.max(h2, 0.5)}%` }}>
                                            {/* Text Inside */}
                                            {h2 > 12 && <span className="text-[6px] sm:text-[8px] text-white font-black leading-none truncate w-full text-center px-0.5">{pUsed.toFixed(0)}%</span>}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="absolute -bottom-6 text-[8px] sm:text-[10px] font-bold text-slate-500 truncate w-full text-center px-1 group-hover:text-slate-800 transition-colors">
                                    {d[xAxisKey]}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default function App() {
  const [accessRole, setAccessRole] = useState(() => localStorage.getItem('app_access_role') || null);
  const [user, setUser] = useState(null);
  
  // Custom Passwords State
  const [adminPwd, setAdminPwd] = useState('1234');
  const [viewerPwd, setViewerPwd] = useState('monchai');
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [tempAdminPwd, setTempAdminPwd] = useState('');
  const [tempViewerPwd, setTempViewerPwd] = useState('');

  const [currentView, setCurrentView] = useState('vessel');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); 
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [uploadMonthTab, setUploadMonthTab] = useState(new Date().getMonth().toString());
  const [dashboardMonth, setDashboardMonth] = useState('All');
  const [mapMonthTab, setMapMonthTab] = useState('0');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);

  const initMonthlyState = (prefix) => Array.from({length: 12}, (_, i) => ({ id: `${prefix}_${i}`, name: null, data: [], company: 'SCM', month: i.toString() }));
  
  const [budgetUploads, setBudgetUploads] = useState(initMonthlyState('budget'));
  const [poUploads, setPoUploads] = useState(initMonthlyState('po'));
  const [prUploads, setPrUploads] = useState(initMonthlyState('pr'));
  const [glMasterFile, setGlMasterFile] = useState(null);
  const [glMasterMap, setGlMasterMap] = useState({}); 
  const [glNameMap, setGlNameMap] = useState({}); 
  const [vesselMap, setVesselMap] = useState({}); 
  const [showVesselMapModal, setShowVesselMapModal] = useState(false);
  const [expandedMapRows, setExpandedMapRows] = useState({}); 
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [selectedVessel, setSelectedVessel] = useState([]);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedReqByPerMonth, setSelectedReqByPerMonth] = useState({}); 
  const [excludedTxIds, setExcludedTxIds] = useState(new Set());
  const [exchangeRates, setExchangeRates] = useState({}); 
  
  const [expandedVessels, setExpandedVessels] = useState({}); 
  const [expandedVesselCats, setExpandedVesselCats] = useState({}); 
  const [expandedVesselGLs, setExpandedVesselGLs] = useState({}); 
  const [expandedYearlyCats, setExpandedYearlyCats] = useState({}); 
  const [expandedYearlyGLs, setExpandedYearlyGLs] = useState({}); 
  const [expandedForeignCurrency, setExpandedForeignCurrency] = useState({});

  const handleLoginSuccess = (role) => {
      setAccessRole(role);
      localStorage.setItem('app_access_role', role);
      setCurrentView(role === 'viewer' ? 'vessel' : 'data');
  };

  const handleLogout = () => {
      setAccessRole(null);
      localStorage.removeItem('app_access_role');
  };

  // --- Auth & Initial Data Load ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          try {
            await signInWithCustomToken(auth, __initial_auth_token);
          } catch (tokenErr) {
            console.warn("Custom token mismatch (likely due to external Firebase config). Falling back to anonymous auth...");
            await signInAnonymously(auth);
          }
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) { console.error("Auth failed:", err); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  // Fetch initial non-array state
  useEffect(() => {
    if (!user) return;
    setIsSyncing(true);
    
    const fetchAllData = async () => {
      try {
        const dashboardRef = doc(db, 'artifacts', appId, 'public', 'data', 'state', 'dashboard');
        
        const unsub = onSnapshot(dashboardRef, (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            if (d.glMasterFile) setGlMasterFile(d.glMasterFile);
            if (d.glMasterMap) setGlMasterMap(d.glMasterMap);
            if (d.glNameMap) setGlNameMap(d.glNameMap);
            if (d.vesselMap) setVesselMap(d.vesselMap);
            if (d.excludedTxIds) setExcludedTxIds(new Set(d.excludedTxIds));
            if (d.selectedReqByPerMonth) setSelectedReqByPerMonth(d.selectedReqByPerMonth);
            if (d.exchangeRates) setExchangeRates(d.exchangeRates);
            
            if (d.adminPwd) setAdminPwd(d.adminPwd);
            if (d.viewerPwd) setViewerPwd(d.viewerPwd);
          }
        }, (err) => {
          console.error("Dashboard fetch failed:", err);
        });

        // Helper to reconstruct compressed chunked data
        const reconstructData = async (type, collName) => {
            try {
                const collRef = collection(db, 'artifacts', appId, 'public', 'data', collName);
                const snap = await getDocs(collRef);
                if (snap.empty) return [];
                
                const docs = snap.docs.map(d => ({id: d.id, ...d.data()}));
                
                const itemMap = new Map();
                docs.forEach(d => {
                    const itemId = String(d.id || '').split('_chunk_')[0];
                    if (!itemMap.has(itemId)) {
                        itemMap.set(itemId, { chunks: [] });
                    }
                    itemMap.get(itemId).chunks.push(d);
                });

                const reconstructed = [];
                for (let [itemId, itemInfo] of itemMap.entries()) {
                    itemInfo.chunks.sort((a, b) => (a.chunkIndex || 0) - (b.chunkIndex || 0));
                    
                    let fullCompressedString = "";
                    let baseMeta = itemInfo.chunks[0] || {};
                    
                    itemInfo.chunks.forEach(c => {
                        if (c.dataStr) fullCompressedString += String(c.dataStr || "");
                    });

                    let parsedData = [];
                    if (fullCompressedString) {
                        try {
                            let decompressed = null;
                            if (/^[A-Za-z0-9+/=]+$/.test(fullCompressedString) && fullCompressedString.length > 50) {
                                 const binStr = atob(fullCompressedString);
                                 let rawLZ = "";
                                 for(let i=0; i<binStr.length; i+=2) {
                                     rawLZ += String.fromCharCode(binStr.charCodeAt(i) | (binStr.charCodeAt(i+1) << 8));
                                 }
                                 decompressed = LZString.decompress(rawLZ);
                            } else {
                                 decompressed = LZString.decompress(fullCompressedString);
                            }
                            if (decompressed) parsedData = JSON.parse(decompressed);
                        } catch(e) {
                            console.error(`Parse reconstructed data failed for ${collName}`, e);
                        }
                    }

                    reconstructed.push({
                        id: String(itemId),
                        name: baseMeta.name ? String(baseMeta.name) : null,
                        company: baseMeta.company ? String(baseMeta.company) : 'SCM',
                        month: baseMeta.month ? String(baseMeta.month) : '0',
                        type: baseMeta.type ? String(baseMeta.type) : type.toUpperCase(),
                        data: parsedData || []
                    });
                }
                return reconstructed;
            } catch (error) {
                console.error(`Error reconstructing ${collName}:`, error);
                return [];
            }
        };

        const fetchUploads = async (type, setter, initPrefix) => {
           const reconstructedDocs = await reconstructData(type, `uploads_${type}`);
           if ((reconstructedDocs || []).length > 0) {
               let finalUploads = [...reconstructedDocs];
               const existingIds = new Set(reconstructedDocs.map(d => String(d.id)));
               const initSlots = initMonthlyState(initPrefix);
               
               initSlots.forEach(slot => {
                   if (!existingIds.has(String(slot.id))) {
                       finalUploads.push(slot);
                   }
               });
               
               finalUploads.sort((a,b) => String(a.id || '').localeCompare(String(b.id || '')));
               setter(finalUploads);
           }
        };

        await fetchUploads('budget', setBudgetUploads, 'budget');
        await fetchUploads('po', setPoUploads, 'po');
        await fetchUploads('pr', setPrUploads, 'pr');

        return () => unsub();

      } catch(err) {
         console.error("Initial load failed", err);
      } finally {
         setIsSyncing(false);
      }
    };
    
    fetchAllData();

  }, [user]);

  const saveStateToCloud = async (newData, updateType = null, uploadItem = null) => {
    if (!user) return;
    setSyncError(null);
    
    try {
        if (updateType === 'upload_item' && uploadItem) {
             const collName = `uploads_${String(uploadItem.type || '').toLowerCase()}`;
             const baseId = String(uploadItem.id || '');
             
             const collRef = collection(db, 'artifacts', appId, 'public', 'data', collName);
             const oldDocs = await getDocs(collRef);
             for (const d of oldDocs.docs) {
                 if (String(d.id) === baseId || String(d.id).startsWith(`${baseId}_chunk_`)) {
                     await deleteDoc(d.ref);
                 }
             }

             const jsonString = JSON.stringify(uploadItem.data || []);
             const compressedString = LZString.compress(jsonString) || "";
             
             let binStr = "";
             for(let i=0; i<compressedString.length; i++) {
                 const code = compressedString.charCodeAt(i);
                 binStr += String.fromCharCode(code & 0xff) + String.fromCharCode(code >> 8);
             }
             const safeB64 = btoa(binStr);
             
             const CHUNK_SIZE = 500000; 
             const totalChunks = Math.ceil(safeB64.length / CHUNK_SIZE);
             
             if (totalChunks === 0 || safeB64.length === 0) {
                 const docRef = doc(db, 'artifacts', appId, 'public', 'data', collName, baseId);
                 await setDoc(docRef, {
                     id: baseId, name: uploadItem.name || null, company: uploadItem.company || 'SCM', 
                     month: uploadItem.month || '0', type: uploadItem.type || 'BUDGET', 
                     chunkIndex: 0, totalChunks: 1, dataStr: btoa("")
                 }, { merge: true });
             } else {
                 for (let i = 0; i < totalChunks; i++) {
                     const chunkStr = safeB64.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
                     const chunkDocId = i === 0 ? baseId : `${baseId}_chunk_${i}`;
                     const chunkRef = doc(db, 'artifacts', appId, 'public', 'data', collName, chunkDocId);
                     
                     const chunkPayload = {
                         id: baseId,
                         name: uploadItem.name || null,
                         company: uploadItem.company || 'SCM',
                         month: uploadItem.month || '0',
                         type: uploadItem.type || 'BUDGET',
                         chunkIndex: i,
                         totalChunks: totalChunks,
                         dataStr: chunkStr
                     };
                     
                     await setDoc(chunkRef, chunkPayload, { merge: true });
                     await new Promise(resolve => setTimeout(resolve, 30)); 
                 }
             }

        } else if (updateType === 'remove_upload_item' && uploadItem) {
             const collName = `uploads_${String(uploadItem.type || '').toLowerCase()}`;
             const baseId = String(uploadItem.id || '');
             const collRef = collection(db, 'artifacts', appId, 'public', 'data', collName);
             const oldDocs = await getDocs(collRef);
             
             for (const d of oldDocs.docs) {
                 if (String(d.id) === baseId || String(d.id).startsWith(`${baseId}_chunk_`)) {
                     await deleteDoc(d.ref);
                 }
             }
             
        } else {
             const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'state', 'dashboard');
             const dataToSave = { ...newData };
             if (dataToSave.excludedTxIds) {
                 dataToSave.excludedTxIds = Array.from(dataToSave.excludedTxIds);
             }
             delete dataToSave.budgetUploads;
             delete dataToSave.poUploads;
             delete dataToSave.prUploads;
             
             if (Object.keys(dataToSave).length > 0) {
                 await setDoc(docRef, dataToSave, { merge: true });
             }
        }
    } catch (err) { 
        console.error("Save failed:", err); 
        setSyncError("ข้อผิดพลาดเครือข่ายขณะอัปโหลดข้อมูลจำนวนมาก โปรดลองอีกครั้ง");
    }
  };

  const rawBudgetData = useMemo(() => (budgetUploads || []).flatMap(b => (b.data || []).map(row => ({ ...row, __company: b.company || 'Unspecified', __uploadMonth: parseInt(b.month || '0', 10) }))), [budgetUploads]);
  const rawPOData = useMemo(() => (poUploads || []).flatMap(b => (b.data || []).map(row => ({ ...row, __uploadMonth: parseInt(b.month || '0', 10) }))), [poUploads]);
  const rawPRData = useMemo(() => (prUploads || []).flatMap(b => (b.data || []).map(row => ({ ...row, __uploadMonth: parseInt(b.month || '0', 10) }))), [prUploads]);

  const isValidForUploadMonth = (row, dateKeys, uploadMonthIdx) => {
      if (isNaN(uploadMonthIdx) || uploadMonthIdx < 0 || uploadMonthIdx > 11) return false;
      const dateStr = getVal(row, dateKeys);
      const normDate = normalizeDate(dateStr);
      if (normDate && normDate.includes('-')) {
          const parts = normDate.split('-');
          if (parts.length === 3) {
              const actualMonth = parseInt(parts[1], 10) - 1; 
              if (actualMonth >= 0 && actualMonth < 12) {
                  return actualMonth === uploadMonthIdx;
              }
          }
      }
      return true; 
  };

  const rawVesselLists = useMemo(() => {
    const actualMapByMonth = {};
    const globalBudgetsByMonth = {}; 
    for (let i = 0; i < 12; i++) {
        actualMapByMonth[i] = {};
        globalBudgetsByMonth[i] = [];
    }
    
    const prReqMapByMonth = {};
    for (let i = 0; i < 12; i++) prReqMapByMonth[i] = {};
    
    (rawPRData || []).forEach(row => {
        const mIdx = parseInt(row.__uploadMonth || '0', 10);
        if (!isValidForUploadMonth(row, ['Requisition Date', 'Req. Date', 'Date'], mIdx)) return;

        const linkedPo = getVal(row, ['Purchase Order', 'PO', 'Purch.Doc.']);
        const req = getVal(row, ['Requisitioner']);
        if (linkedPo && req) {
            prReqMapByMonth[mIdx][linkedPo] = req;
        }
    });

    const processMapping = (row, type) => {
        const mIdx = parseInt(row.__uploadMonth || '0', 10);
        const dateKeys = type === 'PO' ? ['Posting Date', 'Doc. Date', 'Document Date', 'Date'] : ['Requisition Date', 'Req. Date', 'Date'];
        
        if (!isValidForUploadMonth(row, dateKeys, mIdx)) return;

        let cleanGl = normalizeGL(getVal(row, ['G/L Account', 'G/L Acct', 'GL Account', 'GL Acct', 'Account']));
        const textDesc = getVal(row, ['Short Text', 'Text', 'Description']).toUpperCase();
        if (cleanGl === '' && (textDesc.includes('ดีเซล') || textDesc.includes('DIESEL'))) cleanGl = '503101';
        if (!cleanGl || !glMasterMap.hasOwnProperty(cleanGl)) return; 
        
        const v = extractVessel(row);
        if (v) {
            if (!actualMapByMonth[mIdx][v]) actualMapByMonth[mIdx][v] = [];
            const docNo = getVal(row, ['Purch.Doc.', 'TrackingNo', 'PO', 'Purchase Requisition', 'Tracking Number']);
            
            const reqBy = type === 'PO' 
                ? ((prReqMapByMonth[mIdx] && prReqMapByMonth[mIdx][docNo]) || `[PO: ${getVal(row, ['Created by', 'Name 2']) || 'Unknown'}]`) 
                : (getVal(row, ['Requisitioner']) || 'Unknown');
            
            const dateStr = getVal(row, dateKeys);
            const originalAmount = parseAmount(getVal(row, ['Net Value', 'Amount', 'Total Value']));
            
            actualMapByMonth[mIdx][v].push({ type: String(type || ''), date: String(dateStr || ''), docNo: String(docNo || ''), text: String(getVal(row, ['Short Text', 'Text']) || ''), gl: String(cleanGl || ''), amount: originalAmount, reqBy: String(reqBy || '') });
        }
    };
    (rawPOData || []).forEach(row => processMapping(row, 'PO'));
    (rawPRData || []).forEach(row => processMapping(row, 'PR'));
    
    (rawBudgetData || []).forEach(row => { 
        const t = getVal(row, ['Tracking No', 'TrackingNo']); 
        const mIdx = parseInt(row.__uploadMonth || '0', 10);
        if (t && !isNaN(mIdx) && mIdx >= 0 && mIdx < 12) {
            const vesselName = String(t).toUpperCase();
            if (!globalBudgetsByMonth[mIdx].includes(vesselName)) {
                globalBudgetsByMonth[mIdx].push(vesselName);
            }
        }
    });

    for (let i = 0; i < 12; i++) {
        globalBudgetsByMonth[i].sort();
    }

    return { actualMapByMonth, globalBudgetsByMonth };
  }, [rawPOData, rawPRData, rawBudgetData, glMasterMap, glMasterFile]);

  const unmappedPerMonth = useMemo(() => {
     const counts = {};
     for (let m = 0; m < 12; m++) {
         let count = 0;
         Object.keys(rawVesselLists.actualMapByMonth[m] || {}).forEach(actual => {
             const exactMatch = (rawVesselLists.globalBudgetsByMonth[m] || []).includes(actual);
             const mappedVal = vesselMap[m]?.[actual];
             if (!exactMatch && !mappedVal && mappedVal !== '__IGNORE__') count++; 
         });
         counts[m] = count;
     }
     return counts;
  }, [rawVesselLists, vesselMap]);

  const totalUnmappedCount = useMemo(() => {
    if (dashboardMonth === 'All') return Object.values(unmappedPerMonth).reduce((a, b) => a + b, 0);
    return unmappedPerMonth[dashboardMonth] || 0;
  }, [unmappedPerMonth, dashboardMonth]);

  const vesselCompanyMap = useMemo(() => {
    const map = {};
    (rawBudgetData || []).forEach(row => {
      const v = String(getVal(row, ['Tracking No', 'TrackingNo'])).toUpperCase();
      if (v) map[v] = String(row.__company || 'SCM');
    });
    return map;
  }, [rawBudgetData]);

  const baseData = useMemo(() => {
    const allTransactions = [];
    const finalVesselsSet = new Set();
    const yearsSet = new Set();
    const hasGL = !!glMasterFile;
    
    const poSetByMonth = {};
    for (let i = 0; i < 12; i++) poSetByMonth[i] = new Set();
    
    const prReqMapByMonth = {};
    for (let i = 0; i < 12; i++) prReqMapByMonth[i] = {};

    (rawPRData || []).forEach(row => { 
        const mIdx = parseInt(row.__uploadMonth || '0', 10);
        const dateKeys = ['Requisition Date', 'Req. Date', 'Date'];
        if (!isValidForUploadMonth(row, dateKeys, mIdx)) return;

        const l = getVal(row, ['Purchase Order', 'PO']); 
        const r = getVal(row, ['Requisitioner']); 
        if (l && r) prReqMapByMonth[mIdx][l] = r; 
    });

    (rawPOData || []).forEach((row, idx) => {
      const mIdx = parseInt(row.__uploadMonth || '0', 10); 
      const dateKeys = ['Doc. Date', 'Document Date', 'Date', 'Posting Date'];
      if (!isValidForUploadMonth(row, dateKeys, mIdx)) return;

      const originalAmount = parseAmount(getVal(row, ['Net Value', 'Net price', 'Amount']));
      if (originalAmount === 0) return;
      let cleanGl = normalizeGL(getVal(row, ['G/L Account', 'G/L Acct', 'GL Account']));
      const text = getVal(row, ['Short Text', 'Text']) || 'N/A';
      if (cleanGl === '' && text.toUpperCase().includes('ดีเซล')) cleanGl = '503101';
      if (!cleanGl) return;
      let cat = hasGL ? glMasterMap[cleanGl] : fallbackMapGLToCategory(cleanGl, text);
      if (hasGL && !glMasterMap.hasOwnProperty(cleanGl)) return;
      if (!hasGL && cat === '99 - OTHER DEPT / UNMAPPED GL') return;
      
      const dateStr = getVal(row, dateKeys);
      const normDate = normalizeDate(dateStr);
      
      const year = normDate ? normDate.split('-')[0] : '';
      if (year.length === 4) yearsSet.add(year);
      const rawV = extractVessel(row) || 'UNMAPPED';
      const v = (mIdx >= 0 ? vesselMap[mIdx]?.[rawV] : undefined) || rawV;
      if (v === '__IGNORE__') return;
      finalVesselsSet.add(v);
      const doc = getVal(row, ['Purch.Doc.', 'PO']);
      if (doc) poSetByMonth[mIdx].add(doc);
      
      const company = vesselCompanyMap[v] || 'Unmapped';
      const reqBy = (prReqMapByMonth[mIdx][doc]) 
                    ? prReqMapByMonth[mIdx][doc] 
                    : `[PO: ${getVal(row, ['Created by']) || 'Unknown'}]`;

      const rawCurrency = String(getVal(row, ['Crcy', 'Currency']) || 'THB').toUpperCase().trim();
      const currency = rawCurrency === '' ? 'THB' : rawCurrency;
      let exRate = 1;
      if (currency !== 'THB') {
          exRate = (exchangeRates[mIdx] && exchangeRates[mIdx][currency] !== undefined) ? Number(exchangeRates[mIdx][currency]) : 0;
      }
      const finalAmount = originalAmount * exRate;

      allTransactions.push({ id: `tx_po_${mIdx}_${idx}`, dateStr: String(dateStr || ''), normDate: String(normDate || ''), monthIdx: mIdx, year: String(year || ''), company: String(company || ''), vessel: String(v || ''), rawVesselOriginal: String(rawV || ''), tracking: String(doc || '-'), refPr: '', glCode: String(cleanGl || ''), gl: String(cat || ''), text: String(text || ''), originalAmount: originalAmount, currency: currency, exRate: exRate, amount: finalAmount, type: 'PO', reqBy: String(reqBy) });
    });

    (rawPRData || []).forEach((row, idx) => {
      const mIdx = parseInt(row.__uploadMonth || '0', 10); 
      const dateKeys = ['Requisition Date', 'Req. Date', 'Date'];
      if (!isValidForUploadMonth(row, dateKeys, mIdx)) return;

      const originalAmount = parseAmount(getVal(row, ['Total Value', 'Amount']));
      if (originalAmount === 0) return;
      
      const pr = getVal(row, ['Purchase Requisition', 'Tracking Number']);
      const po = getVal(row, ['Purchase Order', 'PO']);
      
      if (po && poSetByMonth[mIdx].has(po)) {
          const parent = allTransactions.find(tx => tx.type === 'PO' && tx.tracking === po && tx.monthIdx === mIdx);
          if (parent && !parent.refPr.includes(pr)) parent.refPr = parent.refPr ? `${parent.refPr}, ${pr}` : String(pr || '');
          return;
      }

      let cleanGl = normalizeGL(getVal(row, ['G/L Account', 'GL Account']));
      const text = getVal(row, ['Short Text', 'Text']) || 'N/A';
      if (cleanGl === '' && text.toUpperCase().includes('ดีเซล')) cleanGl = '503101';
      if (!cleanGl) return;
      let cat = hasGL ? glMasterMap[cleanGl] : fallbackMapGLToCategory(cleanGl, text);
      if (hasGL && !glMasterMap.hasOwnProperty(cleanGl)) return;
      
      const dateStr = getVal(row, dateKeys);
      const normDate = normalizeDate(dateStr);
      
      const rawV = extractVessel(row) || 'UNMAPPED';
      const v = (mIdx >= 0 ? vesselMap[mIdx]?.[rawV] : undefined) || rawV;
      if (v === '__IGNORE__') return;
      finalVesselsSet.add(v);
      
      const company = vesselCompanyMap[v] || 'Unmapped';

      const rawCurrency = String(getVal(row, ['Currency', 'Crcy']) || 'THB').toUpperCase().trim();
      const currency = rawCurrency === '' ? 'THB' : rawCurrency;
      let exRate = 1;
      if (currency !== 'THB') {
          exRate = (exchangeRates[mIdx] && exchangeRates[mIdx][currency] !== undefined) ? Number(exchangeRates[mIdx][currency]) : 0;
      }
      const finalAmount = originalAmount * exRate;

      allTransactions.push({ id: `tx_pr_${mIdx}_${idx}`, dateStr: String(dateStr || ''), normDate: String(normDate || ''), monthIdx: mIdx, year: normDate ? String(normDate.split('-')[0]) : '', company: String(company || ''), vessel: String(v || ''), rawVesselOriginal: String(rawV || ''), tracking: String(pr || '-'), refPr: '', glCode: String(cleanGl || ''), gl: String(cat || ''), text: String(text || ''), originalAmount: originalAmount, currency: currency, exRate: exRate, amount: finalAmount, type: 'PR', reqBy: String(getVal(row, ['Requisitioner']) || '') });
    });

    (rawBudgetData || []).forEach(row => { const t = getVal(row, ['Tracking No', 'TrackingNo']); if (t) finalVesselsSet.add(String(t).toUpperCase()); });
    return { allTransactions, vesselList: Array.from(finalVesselsSet).sort(), availableYears: Array.from(yearsSet).sort().reverse() };
  }, [rawPOData, rawPRData, rawBudgetData, glMasterMap, vesselMap, glMasterFile, vesselCompanyMap, exchangeRates]);

  const foreignCurrencySummary = useMemo(() => {
      const summary = {}; 
      (baseData.allTransactions || []).forEach(tx => {
          if (tx.currency !== 'THB') {
              if (selectedYear !== 'All' && tx.year !== selectedYear) return;
              if (selectedCompany !== 'All' && tx.company !== selectedCompany) return;
              if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(tx.vessel)) return;
              
              const isEx = excludedTxIds.has(tx.id);
              tx.isExcluded = isEx;

              if (!summary[tx.monthIdx]) summary[tx.monthIdx] = {};
              if (!summary[tx.monthIdx][tx.currency]) {
                  summary[tx.monthIdx][tx.currency] = { totalOrig: 0, totalThb: 0, currentRate: tx.exRate, items: [] };
              }
              
              if (!isEx) {
                  summary[tx.monthIdx][tx.currency].totalOrig += tx.originalAmount;
                  summary[tx.monthIdx][tx.currency].totalThb += tx.amount;
              }
              summary[tx.monthIdx][tx.currency].items.push(tx);
          }
      });
      return summary;
  }, [baseData, selectedYear, selectedCompany, selectedVessel, excludedTxIds]);

  const companyOptions = useMemo(() => {
      const comps = new Set((budgetUploads || []).filter(b => b.name).map(b => b.company || 'SCM'));
      return [{value: 'All', label: 'All Companies'}, ...Array.from(comps).map(c => ({value: String(c), label: String(c)})), {value: 'Unmapped', label: 'Unmapped / No Budget'}];
  }, [budgetUploads]);

  const vesselOptions = useMemo(() => {
    let vessels = new Set();
    
    (baseData.allTransactions || []).forEach(tx => {
        if (dashboardMonth !== 'All' && String(tx.monthIdx) !== dashboardMonth) return;
        vessels.add(tx.vessel);
    });

    (rawBudgetData || []).forEach(row => {
        const mIdx = parseInt(row.__uploadMonth || '0', 10);
        if (dashboardMonth !== 'All' && String(mIdx) !== dashboardMonth) return;
        const t = getVal(row, ['Tracking No', 'TrackingNo']);
        if (t) vessels.add(String(t).toUpperCase());
    });

    let filteredVessels = [];
    vessels.forEach(v => {
        const vComp = vesselCompanyMap[v] || 'Unmapped';
        if (selectedCompany === 'All' || vComp === selectedCompany) {
            filteredVessels.push(v);
        }
    });

    return filteredVessels.sort().map(v => ({ value: String(v), label: String(v) }));
  }, [baseData.allTransactions, rawBudgetData, vesselCompanyMap, selectedCompany, dashboardMonth]);

  const currentReqByOptions = useMemo(() => {
      const reqSet = new Set();
      (baseData.allTransactions || []).forEach(tx => {
          if (selectedYear !== 'All' && tx.year !== selectedYear) return;
          if (selectedCompany !== 'All' && tx.company !== selectedCompany) return;
          if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(tx.vessel)) return;
          if (dashboardMonth !== 'All' && String(tx.monthIdx) !== dashboardMonth) return;
          if (tx.reqBy) reqSet.add(tx.reqBy);
      });
      return Array.from(reqSet).sort().map(v => ({value: String(v), label: String(v)}));
  }, [baseData.allTransactions, selectedYear, selectedCompany, selectedVessel, dashboardMonth]);

  const currentSelectedReqBy = selectedReqByPerMonth[dashboardMonth] || [];

  const dashboardData = useMemo(() => {
    let monthlyBudgets = new Array(12).fill(0), monthlyActuals = new Array(12).fill(0);
    let vSummary = {}, yearly = {};
    CATEGORIES_18.forEach(cat => yearly[cat] = { name: String(cat), monthsAct: new Array(12).fill(0), monthsBgt: new Array(12).fill(0), totalAct: 0, totalBgt: 0, gls: {} });
    
    (baseData.vesselList || []).forEach(v => {
        const vComp = vesselCompanyMap[v] || 'Unmapped';
        if (selectedCompany !== 'All' && vComp !== selectedCompany) return;
        if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(String(v))) return;

        vSummary[v] = { vessel: String(v || ''), budget: 0, actual: 0, categories: {} };
        CATEGORIES_18.forEach(c => vSummary[v].categories[c] = { name: String(c), budget: 0, actual: 0, gls: {} });
    });

    (rawBudgetData || []).forEach(row => {
       const v = String(getVal(row, ['Tracking No', 'TrackingNo'])).toUpperCase();
       if (selectedCompany !== 'All' && row.__company !== selectedCompany) return;
       if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(v)) return;
       const rawCat = String(getVal(row, ['Category Group', 'Category of Cost'])).trim();
       let cat = CATEGORIES_18.find(c => c.toUpperCase().includes(rawCat.toUpperCase())) || rawCat;
       const gl = normalizeGL(getVal(row, ['G/L Account', 'GL Account'])), glName = getVal(row, ['G/L Name', 'Detail GL']);
       if (!yearly[cat]) yearly[cat] = { name: String(cat || ''), monthsAct: new Array(12).fill(0), monthsBgt: new Array(12).fill(0), totalAct: 0, totalBgt: 0, gls: {} };
       if (!vSummary[v]) { vSummary[v] = { vessel: String(v || ''), budget: 0, actual: 0, categories: {} }; CATEGORIES_18.forEach(c => vSummary[v].categories[c] = { name: String(c), budget: 0, actual: 0, gls: {} }); }
       
       // FIX: Only process the month column that matches the upload tab!
       const m = row.__uploadMonth;
       if (m >= 0 && m < 12) {
           const val = parseAmount(row[BUDGET_MONTH_COLS[m]]);
           if (!isNaN(val)) {
              monthlyBudgets[m] += val;
              if (gl) {
                  if (!yearly[cat].gls[gl]) yearly[cat].gls[gl] = { glCode: String(gl || ''), name: String(glName || ''), monthsAct: new Array(12).fill(0), monthsBgt: new Array(12).fill(0), totalAct: 0, totalBgt: 0, items: [] };
                  yearly[cat].gls[gl].monthsBgt[m] += val; yearly[cat].gls[gl].totalBgt += val;
              }
              yearly[cat].monthsBgt[m] += val; yearly[cat].totalBgt += val;
              if (dashboardMonth === 'All' || dashboardMonth === String(m)) {
                if (vSummary[v]) {
                    vSummary[v].budget += val;
                    if (!vSummary[v].categories[cat]) vSummary[v].categories[cat] = { name: String(cat || ''), budget: 0, actual: 0, gls: {} };
                    vSummary[v].categories[cat].budget += val;
                    if (gl) {
                        if (!vSummary[v].categories[cat].gls[gl]) vSummary[v].categories[cat].gls[gl] = { glCode: String(gl || ''), name: String(glName || ''), budget: 0, actual: 0, items: [] };
                        vSummary[v].categories[cat].gls[gl].budget += val;
                    }
                }
              }
           }
       }
    });

    (baseData.allTransactions || []).forEach(tx => {
      if (selectedYear !== 'All' && tx.year !== selectedYear) return;
      if (selectedCompany !== 'All' && tx.company !== selectedCompany) return;
      if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(tx.vessel)) return; 
      const activeReq = selectedReqByPerMonth[dashboardMonth] || [];
      if ((activeReq || []).length > 0 && !(activeReq || []).includes(tx.reqBy)) return;
      
      const isEx = excludedTxIds.has(tx.id);
      tx.isExcluded = isEx;
      
      if (tx.monthIdx >= 0 && tx.monthIdx < 12) {
            if (!yearly[tx.gl]) yearly[tx.gl] = { name: String(tx.gl || ''), monthsAct: new Array(12).fill(0), monthsBgt: new Array(12).fill(0), totalAct: 0, totalBgt: 0, gls: {} };
            if (!yearly[tx.gl].gls[tx.glCode]) yearly[tx.gl].gls[tx.glCode] = { glCode: String(tx.glCode || ''), name: tx.rawGlName ? String(tx.rawGlName) : glNameMap[tx.glCode] ? String(glNameMap[tx.glCode]) : 'Unknown', monthsAct: new Array(12).fill(0), monthsBgt: new Array(12).fill(0), totalAct: 0, totalBgt: 0, items: [] };
            
            if (!isEx) {
                monthlyActuals[tx.monthIdx] += tx.amount;
                yearly[tx.gl].monthsAct[tx.monthIdx] += tx.amount; yearly[tx.gl].totalAct += tx.amount;
                yearly[tx.gl].gls[tx.glCode].monthsAct[tx.monthIdx] += tx.amount; yearly[tx.gl].gls[tx.glCode].totalAct += tx.amount;
            }
            yearly[tx.gl].gls[tx.glCode].items.push(tx);
      }
      
      if (dashboardMonth !== 'All' && dashboardMonth !== String(tx.monthIdx)) return;
      
      if (vSummary[tx.vessel]) {
          if (!vSummary[tx.vessel].categories[tx.gl]) vSummary[tx.vessel].categories[tx.gl] = { name: String(tx.gl || ''), budget: 0, actual: 0, gls: {} };
          if (!vSummary[tx.vessel].categories[tx.gl].gls[tx.glCode]) vSummary[tx.vessel].categories[tx.gl].gls[tx.glCode] = { glCode: String(tx.glCode || ''), name: tx.rawGlName ? String(tx.rawGlName) : glNameMap[tx.glCode] ? String(glNameMap[tx.glCode]) : 'Unknown', budget: 0, actual: 0, items: [] };
          
          if (!isEx) {
              vSummary[tx.vessel].actual += tx.amount;
              vSummary[tx.vessel].categories[tx.gl].actual += tx.amount;
              vSummary[tx.vessel].categories[tx.gl].gls[tx.glCode].actual += tx.amount;
          }
          vSummary[tx.vessel].categories[tx.gl].gls[tx.glCode].items.push(tx);
      }
    });

    let tB = dashboardMonth === 'All' ? monthlyBudgets.reduce((a,b)=>a+b, 0) : monthlyBudgets[parseInt(dashboardMonth)];
    let tA = dashboardMonth === 'All' ? monthlyActuals.reduce((a,b)=>a+b, 0) : monthlyActuals[parseInt(dashboardMonth)];
    let vList = Object.values(vSummary).map(v => {
        let cats = Object.values(v.categories || {}).map(cat => ({ ...cat, variance: cat.budget - cat.actual, percent: cat.budget > 0 ? (cat.actual/cat.budget)*100 : (cat.actual>0?100:0), glsArray: Object.values(cat.gls || {}).map(g => ({ ...g, variance: g.budget-g.actual, percent: g.budget>0?(g.actual/g.budget)*100: (g.actual>0?100:0) })).sort((a,b)=>b.actual-a.actual) })).filter(c=>c.budget>0||c.actual>0);
        return { ...v, variance: v.budget-v.actual, percent: v.budget>0?(v.actual/v.budget)*100:(v.actual>0?100:0), catDetails: cats.sort((a,b)=>a.variance-b.variance) };
    })
    .filter(v => v.budget !== 0 || v.actual !== 0 || (v.catDetails && v.catDetails.length > 0))
    .sort((a,b)=>a.variance-b.variance);

    return { vesselSummaries: vList, yearlySummary: Object.values(yearly).filter(c=>c.totalBgt>0||c.totalAct>0).sort((a,b)=>String(a.name || '').localeCompare(String(b.name || ''))), kpis: { totalBudget: tB, totalActual: tA, variance: tB-tA, percent: tB>0 ? ((tA/tB)*100).toFixed(1) : 0 } };
  }, [baseData, selectedCompany, selectedVessel, dashboardMonth, selectedYear, selectedReqByPerMonth, excludedTxIds, glNameMap]);

  const graphSelectedVessel = useMemo(() => {
      if (selectedVessel && selectedVessel.length > 0) return selectedVessel[0];
      if (dashboardData.vesselSummaries && dashboardData.vesselSummaries.length > 0) return dashboardData.vesselSummaries[0].vessel;
      return null;
  }, [selectedVessel, dashboardData.vesselSummaries]);

  const monthlyGraphData = useMemo(() => {
      if (!graphSelectedVessel) return [];
      let data = Array.from({length: 12}, (_, i) => ({ month: MONTHS[i].short, budget: 0, actual: 0 }));
      
      (rawBudgetData || []).forEach(row => {
          const v = String(getVal(row, ['Tracking No', 'TrackingNo'])).toUpperCase();
          if (v !== graphSelectedVessel) return;
          if (selectedCompany !== 'All' && row.__company !== selectedCompany) return;
          const m = row.__uploadMonth;
          if (m >= 0 && m < 12) {
              const val = parseAmount(row[BUDGET_MONTH_COLS[m]]);
              if (!isNaN(val)) data[m].budget += val;
          }
      });

      (baseData.allTransactions || []).forEach(tx => {
          if (tx.vessel !== graphSelectedVessel) return;
          if (selectedYear !== 'All' && tx.year !== selectedYear) return;
          if (selectedCompany !== 'All' && tx.company !== selectedCompany) return;
          if (excludedTxIds.has(tx.id)) return;
          if (tx.monthIdx >= 0 && tx.monthIdx < 12) {
              data[tx.monthIdx].actual += tx.amount;
          }
      });
      return data;
  }, [graphSelectedVessel, rawBudgetData, baseData.allTransactions, selectedCompany, selectedYear, excludedTxIds]);

  const yearlyGraphData = useMemo(() => {
      let vMap = {};
      (baseData.vesselList || []).forEach(v => {
          const vComp = vesselCompanyMap[v] || 'Unmapped';
          if (selectedCompany !== 'All' && vComp !== selectedCompany) return;
          if ((selectedVessel || []).length > 0 && !(selectedVessel || []).includes(String(v))) return;
          vMap[v] = { vessel: v, budget: 0, actual: 0 };
      });

      (rawBudgetData || []).forEach(row => {
          const v = String(getVal(row, ['Tracking No', 'TrackingNo'])).toUpperCase();
          if (!vMap[v]) return;
          const m = row.__uploadMonth;
          if (m >= 0 && m < 12) {
              const val = parseAmount(row[BUDGET_MONTH_COLS[m]]);
              if (!isNaN(val)) vMap[v].budget += val;
          }
      });

      (baseData.allTransactions || []).forEach(tx => {
          if (!vMap[tx.vessel]) return;
          if (selectedYear !== 'All' && tx.year !== selectedYear) return;
          if (excludedTxIds.has(tx.id)) return;
          vMap[tx.vessel].actual += tx.amount;
      });

      return Object.values(vMap)
          .filter(v => v.budget > 0 || v.actual > 0)
          .map(v => ({ ...v, shortVessel: v.vessel.length > 15 ? v.vessel.substring(0,15)+'...' : v.vessel }))
          .sort((a,b) => b.budget - a.budget);
  }, [baseData, rawBudgetData, selectedCompany, selectedVessel, selectedYear, excludedTxIds, vesselCompanyMap]);

  // --- Handlers ---
  const handleFileUpload = async (e, type, id = null) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setIsRefreshing(true);
    setSyncError(null);
    try {
        let combinedParsedData = [];
        for (const file of files) {
            const text = await file.text();
            combinedParsedData = combinedParsedData.concat(csvToObject(text));
        }
        const file = files[0];
        
        let uploadItemToSave = null;

        if (type === 'PO') {
            const next = (poUploads || []).map(b => {
                 if(b.id === id) {
                     const updatedItem = { ...b, name: file.name, data: combinedParsedData, type: 'PO' };
                     uploadItemToSave = updatedItem;
                     return updatedItem;
                 }
                 return b;
            });
            setPoUploads(next);
        } else if (type === 'PR') {
            const next = (prUploads || []).map(b => {
                 if(b.id === id) {
                     const updatedItem = { ...b, name: file.name, data: combinedParsedData, type: 'PR' };
                     uploadItemToSave = updatedItem;
                     return updatedItem;
                 }
                 return b;
            });
            setPrUploads(next);
        } else if (type === 'BUDGET') {
            const next = (budgetUploads || []).map(b => {
                if(b.id === id) {
                     const updatedItem = { ...b, name: file.name, data: combinedParsedData, company: b.company || 'SCM', type: 'BUDGET' };
                     uploadItemToSave = updatedItem;
                     return updatedItem;
                 }
                 return b;
            });
            setBudgetUploads(next);
        } else if (type === 'GL') {
            const fileName = files.length > 1 ? `${files.length} Files` : files[0].name;
            setGlMasterFile(fileName);
            const catMapObj = {};
            const nameMapObj = {};
            if (combinedParsedData.length > 0) {
                const Keys = Object.keys(combinedParsedData[0]);
                const glKey = Keys.find(k => k.trim().toLowerCase() === 'g/l account') || Keys.find(k => k.trim().toLowerCase() === 'gl account') || Keys.find(k => /g\/?l/i.test(k)) || Keys.find(k => /บัญชี/i.test(k)) || Keys[0];
                const catKey = Keys.find(k => /category/i.test(k) || /group/i.test(k) || /หมวด/i.test(k)) || Keys[1];
                const nameKey = Keys.find(k => /name/i.test(k) || /detail/i.test(k) || /ชื่อ/i.test(k)) || Keys[2] || Keys[1];
                combinedParsedData.forEach(row => {
                    const acc = normalizeGL(row[glKey] || '');
                    const rawCat = String(row[catKey] || '').trim();
                    const name = String(row[nameKey] || '').trim();
                    if (acc) {
                        const matchedCat = CATEGORIES_18.find(c => c.toUpperCase().includes(rawCat.toUpperCase())) || rawCat || 'MAPPED';
                        catMapObj[acc] = matchedCat;
                        nameMapObj[acc] = name;
                    }
                });
            }
            setGlMasterMap(catMapObj);
            setGlNameMap(nameMapObj);
            await saveStateToCloud({ glMasterFile: fileName, glMasterMap: catMapObj, glNameMap: nameMapObj });
        }

        if (uploadItemToSave) {
            await saveStateToCloud({}, 'upload_item', uploadItemToSave);
        }
    } catch (error) {
        console.error("File processing error", error);
        setSyncError("ข้อมูล CSV ไม่ถูกต้อง โปรดตรวจสอบไฟล์อีกครั้ง");
    } finally {
        setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setSyncError(null);
    setBudgetUploads(initMonthlyState('budget'));
    setPoUploads(initMonthlyState('po'));
    setPrUploads(initMonthlyState('pr'));
    setGlMasterFile(null);
    setGlMasterMap({});
    setGlNameMap({});
    setVesselMap({});
    setExcludedTxIds(new Set());
    setSelectedReqByPerMonth({});
    setExchangeRates({});
    
    if (user) {
        try {
            const deleteSubColl = async (type) => {
                const collRef = collection(db, 'artifacts', appId, 'public', 'data', `uploads_${type}`);
                const snap = await getDocs(collRef);
                for (const docSnap of snap.docs) {
                    await deleteDoc(docSnap.ref);
                    await new Promise(resolve => setTimeout(resolve, 20)); 
                }
            };
            await deleteSubColl('budget');
            await deleteSubColl('po');
            await deleteSubColl('pr');
            
            const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'state', 'dashboard');
            await setDoc(docRef, {
                 glMasterFile: null, glMasterMap: {}, glNameMap: {}, vesselMap: {}, excludedTxIds: [], selectedReqByPerMonth: {}, exchangeRates: {}
            });
        } catch(e) { console.error("Error clearing DB:", e); }
    }

    setIsRefreshing(false);
    setShowResetConfirm(false);
  };

  const addUploadInput = (setter, month, prefix) => {
    const newItem = { id: `${prefix}_manual_${Date.now()}`, name: null, data: [], company: 'SCM', month: String(month), type: prefix.toUpperCase() };
    setter(prev => [...(prev || []), newItem]);
  };
  
  const removeUploadInput = async (setter, id, month, type) => {
    const isInitSlot = id.startsWith(type.toLowerCase() + '_');
    let itemToRemove = null;
    
    setter(prev => {
        let next;
        if (isInitSlot) {
            itemToRemove = (prev || []).find(b => b.id === id);
            next = (prev || []).map(b => b.id === id ? { ...b, name: null, data: [], company: 'SCM' } : b);
        } else {
            itemToRemove = (prev || []).find(b => b.id === id);
            next = (prev || []).filter(b => b.id !== id);
        }
        return next.length === 0 ? initMonthlyState(type.toLowerCase()) : next;
    });

    if (itemToRemove && itemToRemove.name) {
         itemToRemove.type = type;
         await saveStateToCloud({}, 'remove_upload_item', itemToRemove);
    }
  };

  const handleCompanyChange = async (id, newCompany) => {
    let targetUpload = null;
    const next = (budgetUploads || []).map(b => {
        if (b.id === id) {
            const updated = { ...b, company: newCompany };
            targetUpload = updated;
            return updated;
        }
        return b;
    });
    setBudgetUploads(next);
    if(targetUpload) await saveStateToCloud({}, 'upload_item', targetUpload);
  };

  const toggleExclude = (e, txId) => {
    e.stopPropagation();
    setExcludedTxIds(prev => {
        const next = new Set(prev);
        if (next.has(txId)) next.delete(txId);
        else next.add(txId);
        saveStateToCloud({ excludedTxIds: Array.from(next) });
        return next;
    });
  };

  const handleVesselMapChange = (month, actualVessel, targetBudgetVessel) => {
    setVesselMap(prev => {
        const next = { ...prev };
        if (!next[month]) next[month] = {};
        if (targetBudgetVessel === '' || targetBudgetVessel === actualVessel) delete next[month][actualVessel];
        else next[month][actualVessel] = targetBudgetVessel;
        saveStateToCloud({ vesselMap: next });
        return next;
    });
  };

  const toggleIgnoreVesselMap = (month, actualVessel) => {
    setVesselMap(prev => {
        const next = { ...prev };
        if (!next[month]) next[month] = {};
        if (next[month][actualVessel] === '__IGNORE__') delete next[month][actualVessel]; 
        else next[month][actualVessel] = '__IGNORE__'; 
        saveStateToCloud({ vesselMap: next });
        return next;
    });
  };

  const handleReqByChange = (newValues) => {
      const next = { ...selectedReqByPerMonth, [dashboardMonth]: newValues };
      setSelectedReqByPerMonth(next);
      saveStateToCloud({ selectedReqByPerMonth: next });
  };
  
  const handleExchangeRateChange = (monthIdx, currency, value) => {
      const rate = parseFloat(value) || 0;
      const next = { ...exchangeRates };
      if (!next[monthIdx]) next[monthIdx] = {};
      next[monthIdx] = { ...next[monthIdx], [currency]: rate };
      setExchangeRates(next);
      saveStateToCloud({ exchangeRates: next });
  };

  const toggleVessel = (vesselName) => setExpandedVessels(prev => ({ ...prev, [vesselName]: !prev[vesselName] }));
  const toggleVesselCat = (e, vesselName, catName) => { e.stopPropagation(); const key = `${vesselName}_${catName}`; setExpandedVesselCats(prev => ({ ...prev, [key]: !prev[key] })); };
  const toggleVesselGL = (e, vesselName, catName, glCode) => { e.stopPropagation(); const key = `${vesselName}_${catName}_${glCode}`; setExpandedVesselGLs(prev => ({ ...prev, [key]: !prev[key] })); };
  const toggleYearlyCat = (catName) => setExpandedYearlyCats(prev => ({ ...prev, [catName]: !prev[catName] }));
  const toggleYearlyGL = (e, catName, glCode) => { e.stopPropagation(); const key = `${catName}_${glCode}`; setExpandedYearlyGLs(prev => ({ ...prev, [key]: !prev[key] })); };
  const toggleMapRow = (month, vName) => { const key = `${month}_${vName}`; setExpandedMapRows(prev => ({ ...prev, [key]: !prev[key] })); };
  const toggleForeignCurrency = (key) => setExpandedForeignCurrency(prev => ({ ...prev, [key]: !prev[key] }));

  if (!accessRole) {
      return <LoginScreen onLogin={handleLoginSuccess} adminPwd={adminPwd} viewerPwd={viewerPwd} />;
  }

  const hasForeignCurrency = Object.keys(foreignCurrencySummary).some(mIdx => {
      if (dashboardMonth !== 'All' && String(mIdx) !== dashboardMonth) return false;
      return Object.keys(foreignCurrencySummary[mIdx]).length > 0;
  });

  return (
    <div className="fixed inset-0 w-full h-screen bg-slate-50/80 font-sans text-slate-800 flex flex-col md:flex-row overflow-hidden selection:bg-blue-100 selection:text-blue-900 z-0">
      
      {/* Desktop Sidebar - ยุบให้หายไป 100% (w-0) เมื่อปิด */}
      <div className={`hidden md:flex bg-slate-900 text-slate-300 flex-col shrink-0 shadow-2xl z-40 h-full transition-all duration-300 overflow-hidden ${isSidebarOpen ? 'w-64' : 'w-0'}`}>
        <div className="flex flex-col h-full w-full min-w-[16rem]"> {/* ล็อกความกว้างภายในไว้ที่ 64 (16rem) เพื่อไม่ให้ข้อความเด้งตอนกำลังหดตัว */}
          <div className="p-4 border-b border-slate-700/50 flex justify-between items-center h-14 shrink-0">
             <span className="font-black tracking-wider text-sm text-white">OPT. <span className="text-blue-400">Budget</span></span>
             <button onClick={() => setIsSidebarOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors w-7 h-7 flex items-center justify-center text-xs">✕</button>
          </div>
          <nav className="flex flex-col p-3 gap-2 overflow-y-auto hide-scrollbar flex-1">
            {['admin', 'superadmin'].includes(accessRole) && (
                <button onClick={() => setCurrentView('data')} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full ${currentView === 'data' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                    <span className="text-xl">📂</span> Data Uploads
                </button>
            )}
            <button onClick={() => setCurrentView('vessel')} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full ${currentView === 'vessel' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                <span className="text-xl">🚢</span> Vessel Summary
            </button>
            <button onClick={() => setCurrentView('yearly')} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full ${currentView === 'yearly' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                <span className="text-xl">📅</span> 12-Month Matrix
            </button>
            <button onClick={() => setCurrentView('graph_monthly')} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full ${currentView === 'graph_monthly' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                <span className="text-xl">📊</span> กราฟรายเดือน/ลำ
            </button>
            <button onClick={() => setCurrentView('graph_yearly')} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full ${currentView === 'graph_yearly' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                <span className="text-xl">📈</span> กราฟรายปี/ลำ
            </button>
            
            {accessRole === 'superadmin' && (
                <button onClick={() => { setTempAdminPwd(adminPwd); setTempViewerPwd(viewerPwd); setShowPwdModal(true); }} className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all text-sm w-full mt-auto ${showPwdModal ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
                    <span className="text-xl">🔑</span> ตั้งค่ารหัสผ่าน
                </button>
            )}
          </nav>
          <div className="p-3 shrink-0 border-t border-slate-800">
              <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-slate-400 hover:bg-rose-500 hover:text-white transition-all text-sm w-full">
                  <span className="text-xl">🚪</span> ออกจากระบบ
              </button>
          </div>
        </div>
      </div>

      {/* Main Content Area Wrapper */}
      <div className="flex-1 flex flex-col w-full h-full relative z-0 overflow-hidden">
          
        {/* Top Header (แสดงตลอดเวลาใน Mobile แต่ใน Desktop จะแสดงเฉพาะตอนแถบซ้ายถูกยุบ) */}
        <div className={`bg-slate-900 text-white h-14 flex items-center justify-between px-4 shadow-md z-30 shrink-0 ${isSidebarOpen ? 'md:hidden' : 'flex'}`}>
            <div className="flex items-center gap-3">
                {/* ปุ่มเรียกแถบซ้ายกลับมา (Desktop Only) */}
                <button onClick={() => setIsSidebarOpen(true)} className="hidden md:flex text-slate-300 hover:text-white text-2xl pb-1 items-center justify-center transition-colors">
                    ☰
                </button>
                <span className="font-black tracking-wider text-sm">OPT. <span className="text-blue-400">Budget</span></span>
            </div>
            {user && (
                <div className="flex gap-2">
                    {/* ปุ่ม Logout สำหรับหน้าจอเล็ก */}
                    <button onClick={handleLogout} className="md:hidden text-rose-400 hover:text-rose-300 text-sm font-bold px-3 py-1.5 bg-rose-900/30 rounded-lg transition-colors">
                        Log out 🚪
                    </button>
                    {/* ปุ่ม Logout สำหรับหน้าจอ Desktop ตอนยุบแถบด้านซ้าย */}
                    <button onClick={handleLogout} className="hidden md:flex text-rose-400 hover:text-rose-300 text-sm font-bold px-3 py-1.5 bg-rose-900/30 rounded-lg transition-colors">
                        Log out 🚪
                    </button>
                </div>
            )}
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8 custom-scrollbar relative w-full mb-16 md:mb-0">
          
          {isSyncing && !syncError && (
            <div className="fixed top-4 right-4 bg-emerald-600 text-white px-3 sm:px-4 py-2 rounded-full text-[10px] sm:text-xs font-bold shadow-xl flex items-center gap-2 animate-bounce z-[9999]">
               <span className="animate-spin">🔄</span> Syncing...
            </div>
          )}

          {syncError && (
            <div className="fixed top-4 right-4 bg-rose-600 text-white px-3 sm:px-4 py-2 rounded-full text-[10px] sm:text-xs font-bold shadow-xl flex items-center gap-2 z-[9999]">
               <span>⚠️</span> {syncError}
            </div>
          )}

          {currentView !== 'data' && (
            <>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 md:mb-6 gap-3 sm:gap-4 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100">
              <div>
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight">
                      {currentView === 'yearly' ? '12-Month Matrix' : currentView === 'graph_monthly' ? 'Monthly Graph per Vessel' : currentView === 'graph_yearly' ? 'Yearly Graph per Vessel' : 'Vessel Performance'}
                  </h1>
                  <p className="text-slate-500 text-[10px] sm:text-xs mt-1">Financial Summary & Monitoring</p>
              </div>
              
              {['admin', 'superadmin'].includes(accessRole) && (
                  <button onClick={() => { setMapMonthTab(dashboardMonth !== 'All' ? dashboardMonth : new Date().getMonth().toString()); setShowVesselMapModal(true); }} className={`w-full sm:w-auto flex justify-center items-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border font-bold text-[11px] sm:text-sm transition-all shadow-sm ${totalUnmappedCount > 0 ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse' : 'bg-white border-slate-200 text-slate-700'}`}><span>🔗</span> Map Vessels {totalUnmappedCount > 0 ? `(${totalUnmappedCount})` : ''}</button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2.5 sm:gap-3 mb-3 md:mb-6 bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 w-full">
              <FilterDropdown icon="🗓️" label="Year" value={selectedYear} onChange={setSelectedYear} options={[{value: 'All', label: 'All Years'}, ...(baseData.availableYears || []).map(y => ({value: String(y), label: String(y)}))]} />
              <FilterDropdown icon="🏢" label="Company" value={selectedCompany} onChange={setSelectedCompany} options={companyOptions} />
              <MultiSelectDropdown icon="🚢" label="Vessel Name" placeholder="All Vessels" selectedValues={selectedVessel} onChange={setSelectedVessel} options={vesselOptions} />
              <MultiSelectDropdown icon="👤" label="Req By" placeholder="All Personnel" selectedValues={currentSelectedReqBy} onChange={handleReqByChange} options={currentReqByOptions} />
            </div>
            
            {currentView === 'vessel' && (
            <div className="flex overflow-x-auto bg-white border border-slate-100 rounded-2xl sm:rounded-3xl mb-4 p-1.5 sm:p-2 custom-scrollbar w-full snap-x">
                {[{value: 'All', label: '📊 YTD Total'}, ...MONTHS].map(m => (
                  <button key={m.value} onClick={() => setDashboardMonth(m.value)} className={`flex-shrink-0 min-w-[90px] sm:min-w-[110px] py-2 sm:py-2.5 px-2 sm:px-4 text-[10px] sm:text-xs font-bold rounded-xl sm:rounded-2xl transition-all snap-center ${dashboardMonth === m.value ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>{m.label}</button>
                ))}
              </div>
            )}
            
          {/* Foreign Currency Manager Panel */}
          {hasForeignCurrency && (
            <div className="bg-amber-50 rounded-2xl sm:rounded-3xl shadow-sm border border-amber-200 overflow-hidden mb-4 sm:mb-8 animate-fadeIn">
              <div className="bg-amber-100/50 p-3 sm:p-5 border-b border-amber-200 flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-amber-200 text-amber-600 rounded-full flex items-center justify-center text-base sm:text-xl shadow-sm shrink-0">🌍</div>
                      <div>
                          <h3 className="font-black text-amber-800 text-xs sm:text-lg">แจ้งเตือน: อัตราแลกเปลี่ยน</h3>
                          <p className="text-[9px] sm:text-xs text-amber-600 font-medium mt-0.5">โปรดใส่อัตราแลกเปลี่ยนเพื่อแปลงเป็น THB</p>
                      </div>
                  </div>
              </div>
              <div className="p-1 custom-scrollbar overflow-x-auto w-full">
                  <table className="w-full text-left min-w-[500px] sm:min-w-[700px]">
                      <thead className="text-[9px] sm:text-[10px] text-amber-700/70 uppercase tracking-wider font-bold border-b border-amber-200/50">
                          <tr>
                              <th className="p-2 sm:p-3 w-20 sm:w-32">Month</th>
                              <th className="p-2 sm:p-3 w-20 sm:w-32 text-center">Currency</th>
                              <th className="p-2 sm:p-3 w-28 sm:w-40 text-right">Original Amt</th>
                              <th className="p-2 sm:p-3 w-28 sm:w-48 text-center">Multiplier</th>
                              <th className="p-2 sm:p-3 w-28 sm:w-40 text-right">THB Amt</th>
                              <th className="p-2 sm:p-3 text-center">Action</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-200/50">
                          {Object.keys(foreignCurrencySummary).filter(mIdx => dashboardMonth === 'All' || dashboardMonth === mIdx).sort((a,b) => parseInt(a)-parseInt(b)).map(mIdx => {
                              return Object.keys(foreignCurrencySummary[mIdx]).sort().map(currency => {
                                  const cData = foreignCurrencySummary[mIdx][currency];
                                  const isMissingRate = cData.currentRate === 0;
                                  const rowKey = `${mIdx}_${currency}`;
                                  const monthLabel = MONTHS.find(m => m.value === mIdx)?.short || `M${mIdx}`;
                                  return (
                                      <React.Fragment key={rowKey}>
                                          <tr className="hover:bg-amber-100/30 transition-colors">
                                              <td className="p-2 sm:p-3 text-[10px] sm:text-sm font-bold text-amber-900">{monthLabel}</td>
                                              <td className="p-2 sm:p-3 text-center">
                                                  <span className="font-black text-amber-800 bg-amber-200/50 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded shadow-sm border border-amber-300/50 text-[10px] sm:text-sm">{currency}</span>
                                              </td>
                                              <td className="p-2 sm:p-3 text-right font-black text-slate-700 text-[10px] sm:text-base">{formatNumber(cData.totalOrig)}</td>
                                              <td className="p-2 sm:p-3 text-center">
                                                  {['admin', 'superadmin'].includes(accessRole) ? (
                                                      <div className="flex justify-center items-center gap-1 sm:gap-2">
                                                          <span className="text-[10px] sm:text-xs font-bold text-amber-600">x</span>
                                                          <input 
                                                            type="number" 
                                                            step="0.0001" 
                                                            value={cData.currentRate || ''} 
                                                            onChange={(e) => handleExchangeRateChange(mIdx, currency, e.target.value)}
                                                            placeholder="เรท..."
                                                            className={`w-16 sm:w-28 text-center p-1 sm:p-2 rounded-lg sm:rounded-xl text-[10px] sm:text-sm font-bold border-2 focus:outline-none focus:ring-2 shadow-inner transition-all ${isMissingRate ? 'border-rose-400 bg-rose-50 placeholder-rose-300 focus:ring-rose-200 text-rose-700 animate-pulse' : 'border-amber-300 bg-white focus:ring-amber-200 text-slate-800'}`}
                                                          />
                                                      </div>
                                                  ) : (
                                                      <span className={`font-black text-[9px] sm:text-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl ${isMissingRate ? 'bg-rose-100 text-rose-600 border border-rose-200' : 'bg-amber-100 text-amber-800'}`}>
                                                          {isMissingRate ? 'รอระบุ' : `x ${cData.currentRate}`}
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="p-2 sm:p-3 text-right">
                                                  <div className="flex flex-col items-end leading-tight">
                                                      <span className={`font-black text-[11px] sm:text-sm ${isMissingRate ? 'text-rose-500' : 'text-emerald-600'}`}>
                                                          {formatNumber(cData.totalThb)}
                                                      </span>
                                                      <span className="text-[8px] sm:text-[9px] font-bold text-amber-600/70 hidden sm:block">THB Eqv.</span>
                                                  </div>
                                              </td>
                                              <td className="p-2 sm:p-3 text-center">
                                                  <button onClick={() => toggleForeignCurrency(rowKey)} className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 border shadow-sm whitespace-nowrap ${expandedForeignCurrency[rowKey] ? 'bg-amber-600 text-white border-amber-700' : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-100'}`}>
                                                      {expandedForeignCurrency[rowKey] ? 'ซ่อน' : `ดู (${cData.items.length})`}
                                                  </button>
                                              </td>
                                          </tr>
                                          {expandedForeignCurrency[rowKey] && (
                                              <tr>
                                                  <td colSpan="6" className="p-0 bg-white">
                                                      <div className="p-2 sm:p-4 border-l-[3px] border-amber-400 ml-2 sm:ml-4 mb-2 sm:mb-4 mt-1 sm:mt-2 rounded-r-xl shadow-sm">
                                                          <TransactionTable items={cData.items} toggleExclude={toggleExclude} borderColor="border-amber-200" readOnly={accessRole === 'viewer'} />
                                                      </div>
                                                  </td>
                                              </tr>
                                          )}
                                      </React.Fragment>
                                  );
                              });
                          })}
                      </tbody>
                  </table>
              </div>
            </div>
          )}
          </>
        )}

        {/* View Data Source (Uploads) */}
        {currentView === 'data' && ['admin', 'superadmin'].includes(accessRole) && (
          <div className="w-full pb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 sm:mb-6 gap-3 sm:gap-4">
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 flex items-center gap-2 sm:gap-3">📂 Data Sources</h1>
              <div className="flex gap-2 w-full sm:w-auto">
                <div className="flex-1 sm:flex-none justify-center bg-emerald-50 text-emerald-700 px-3 sm:px-4 py-2 sm:py-3 rounded-xl sm:rounded-2xl border border-emerald-100 text-[9px] sm:text-[11px] font-black uppercase tracking-tighter flex items-center gap-1.5 sm:gap-2 shadow-sm">
                  <span className="text-sm sm:text-lg">☁️</span> Cloud Active
                </div>
                <button onClick={() => setShowResetConfirm(true)} className="flex-1 sm:flex-none justify-center bg-rose-50 text-rose-600 border border-rose-200 px-3 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl font-bold shadow-sm hover:bg-rose-100 transition-all active:scale-95 text-[10px] sm:text-sm">🔄 ล้างข้อมูล</button>
              </div>
            </div>
            
            <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 mb-4 sm:mb-6">
              <h2 className="text-sm sm:text-lg font-black text-slate-900 mb-3 border-b pb-3 sm:pb-4 flex items-center gap-2">
                <span className="bg-purple-100 text-purple-700 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[10px] sm:text-xs">1</span>
                Upload GL Master
              </h2>
              <label className={`flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4 sm:py-5 rounded-xl sm:rounded-2xl cursor-pointer font-bold border-2 border-dashed transition-all ${glMasterFile ? 'bg-purple-50 text-purple-700 border-purple-300' : 'bg-slate-50 border-slate-300 hover:border-purple-400'}`}>
                <span className="text-2xl sm:text-3xl drop-shadow-sm">🏷️</span>
                <div className="overflow-hidden">
                  <span className="text-[11px] sm:text-sm block truncate">{glMasterFile ? 'GL Master Loaded' : 'Click to Upload GL Master (.csv)'}</span>
                  {glMasterFile && <span className="block text-[9px] sm:text-xs font-medium opacity-80 mt-0.5 sm:mt-1 text-purple-600">{String(glMasterFile)} • ✅ Synced</span>}
                </div>
                <input type="file" accept=".csv" className="hidden" onChange={(e) => handleFileUpload(e, 'GL')} />
              </label>
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-6">
              <div className="p-4 sm:p-5 bg-slate-50 border-b flex items-center gap-2">
                <span className="bg-blue-100 text-blue-700 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[10px] sm:text-xs">2</span>
                <h2 className="text-sm sm:text-lg font-black text-slate-900">Transactions & Budgets</h2>
              </div>
              <div className="flex overflow-x-auto border-b border-slate-100 bg-white custom-scrollbar w-full snap-x snap-mandatory">
                {MONTHS.map(m => (
                  <button key={m.value} onClick={() => setUploadMonthTab(m.value)} className={`flex-1 min-w-[55px] sm:min-w-[70px] px-1 py-3 sm:py-4 font-bold text-[10px] sm:text-xs border-b-[3px] sm:border-b-[4px] transition-all whitespace-nowrap snap-center truncate ${uploadMonthTab === m.value ? 'border-blue-600 text-blue-700 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-800 hover:bg-slate-50'}`}>{m.short}</button>
                ))}
              </div>
              <div className="p-3 sm:p-5 lg:p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 bg-slate-50/30">
                <MonthlyUploadBox title="Budget Data" icon="🎯" colorTheme="indigo" type="BUDGET" uploads={budgetUploads} currentMonth={uploadMonthTab} onAdd={(m) => addUploadInput(setBudgetUploads, m, 'budget')} onRemove={(id, month, type) => removeUploadInput(setBudgetUploads, id, month, type)} onUpload={handleFileUpload} onCompanyChange={handleCompanyChange} />
                <MonthlyUploadBox title="PO Data" icon="📤" colorTheme="green" type="PO" uploads={poUploads} currentMonth={uploadMonthTab} onAdd={(m) => addUploadInput(setPoUploads, m, 'po')} onRemove={(id, month, type) => removeUploadInput(setPoUploads, id, month, type)} onUpload={handleFileUpload} />
                <MonthlyUploadBox title="PR Data" icon="📥" colorTheme="blue" type="PR" uploads={prUploads} currentMonth={uploadMonthTab} onAdd={(m) => addUploadInput(setPrUploads, m, 'pr')} onRemove={(id, month, type) => removeUploadInput(setPrUploads, id, month, type)} onUpload={handleFileUpload} />
              </div>
            </div>
          </div>
        )}

        {/* View Vessel Summary */}
        {currentView === 'vessel' && (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-6 sm:mb-8">
            <div className="overflow-x-auto custom-scrollbar w-full">
              <table className="w-full text-left min-w-[700px] sm:min-w-[900px]">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[9px] sm:text-[11px] border-b tracking-wider">
                  <tr>
                    <th className="p-3 sm:p-5 sticky left-0 z-20 bg-slate-50 border-r w-40 sm:w-1/4 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">Vessel Name</th>
                    <th className="p-3 sm:p-5 text-right w-24 sm:w-auto">Budget</th>
                    <th className="p-3 sm:p-5 text-right w-24 sm:w-auto">Actual</th>
                    <th className="p-3 sm:p-5 text-right w-24 sm:w-auto">Variance</th>
                    <th className="p-3 sm:p-5 text-center w-16 sm:w-auto">Status</th>
                    <th className="p-3 sm:p-5">Quick Analysis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dashboardData.vesselSummaries || []).map((v, idx) => (
                    <React.Fragment key={idx}>
                      <tr onClick={() => toggleVessel(v.vessel)} className={`cursor-pointer transition-colors ${expandedVessels[v.vessel] ? 'bg-blue-50/40 border-l-[3px] sm:border-l-4 border-blue-500' : 'hover:bg-slate-50'}`}>
                        <td className={`p-3 sm:p-4 sticky left-0 z-10 border-r shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] transition-colors ${expandedVessels[v.vessel] ? 'bg-blue-50' : 'bg-white'}`}>
                          <div className="flex items-center gap-2 sm:gap-3">
                            <span className="w-5 h-5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border bg-white shadow-sm text-[8px] sm:text-[10px] transition-transform shrink-0">{expandedVessels[v.vessel] ? '▼' : '▶'}</span>
                            <span className="font-black text-[10px] sm:text-sm text-slate-900 truncate max-w-[100px] sm:max-w-[150px]" title={String(v.vessel || '')}>{String(v.vessel || '')}</span>
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 text-right font-bold text-slate-400 text-[10px] sm:text-sm">{formatInt(v.budget)}</td>
                        <td className="p-3 sm:p-4 text-right font-black text-slate-900 text-[10px] sm:text-sm">{formatInt(v.actual)}</td>
                        <td className={`p-3 sm:p-4 text-right font-black text-[10px] sm:text-sm ${v.variance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {v.variance < 0 ? '' : '+'}{formatInt(v.variance)}
                        </td>
                        <td className="p-3 sm:p-4 text-center">
                          <span className={`text-[8px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md border shadow-sm ${v.variance < 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                            {v.percent.toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-3 sm:p-4">
                          <div className="text-[8px] sm:text-[10px] font-bold p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-slate-50 border border-slate-200 text-slate-500 truncate max-w-[120px] sm:max-w-[200px]">
                            {v.variance < 0 ? `⚠️ เกินงบ: ${String(v.catDetails?.[0]?.name || '-').split('-')[1] || '-'}` : '✅ อยู่ในเกณฑ์ปกติ'}
                          </div>
                        </td>
                      </tr>
                      {expandedVessels[v.vessel] && (
                        <tr>
                          <td colSpan="6" className="p-0 bg-slate-50/30">
                            <div className="pl-4 sm:pl-16 pr-2 sm:pr-6 py-2 sm:py-4">
                              <div className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl overflow-x-auto shadow-sm">
                                <table className="w-full text-left min-w-[500px]">
                                  <thead className="bg-slate-50 text-[9px] sm:text-[10px] uppercase border-b text-slate-400">
                                    <tr>
                                      <th className="p-3 sm:p-4 w-40 sm:w-auto">Category Detail</th>
                                      <th className="p-3 sm:p-4 text-right">Budget</th>
                                      <th className="p-3 sm:p-4 text-right">Actual</th>
                                      <th className="p-3 sm:p-4 text-right">Variance</th>
                                      <th className="p-3 sm:p-4 text-center">% Used</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {(v.catDetails || []).map((cat, ci) => (
                                      <React.Fragment key={ci}>
                                        <tr onClick={(e) => toggleVesselCat(e, v.vessel, cat.name)} className="hover:bg-slate-50 cursor-pointer transition-colors">
                                          <td className="p-3 sm:p-4 flex items-center gap-2 sm:gap-3 font-bold text-slate-800 text-[10px] sm:text-sm">
                                            <span className="text-[7px] sm:text-[8px] w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center border rounded-full bg-white shrink-0">{expandedVesselCats[`${v.vessel}_${cat.name}`] ? '▼' : '▶'}</span>
                                            <span className="truncate max-w-[150px] sm:max-w-[200px]" title={String(cat.name || '')}>{String(cat.name || '')}</span>
                                          </td>
                                          <td className="p-3 sm:p-4 text-right text-slate-400 font-medium text-[10px] sm:text-sm">{formatInt(cat.budget)}</td>
                                          <td className="p-3 sm:p-4 text-right font-black text-slate-900 text-[10px] sm:text-sm">{formatInt(cat.actual)}</td>
                                          <td className={`p-3 sm:p-4 text-right font-bold text-[10px] sm:text-sm ${cat.variance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{formatInt(cat.variance)}</td>
                                          <td className="p-3 sm:p-4 text-center">
                                            <span className="text-[9px] sm:text-[10px] font-black">{cat.percent.toFixed(0)}%</span>
                                          </td>
                                        </tr>
                                        {expandedVesselCats[`${v.vessel}_${cat.name}`] && (cat.glsArray || []).map((gl, gi) => (
                                          <React.Fragment key={gi}>
                                            <tr onClick={(e) => toggleVesselGL(e, v.vessel, cat.name, gl.glCode)} className="bg-slate-50/70 hover:bg-slate-100 cursor-pointer transition-colors border-b border-slate-100">
                                              <td className="p-2 sm:p-3 pl-6 sm:pl-12 flex items-center gap-2 font-bold text-slate-700 text-[9px] sm:text-xs relative">
                                                <div className="absolute left-0 top-0 bottom-0 w-1 sm:w-1.5" style={{backgroundColor: COLORS_18[ci % COLORS_18.length]}}></div>
                                                <span className="text-[7px] sm:text-[8px] opacity-50 shrink-0">{expandedVesselGLs[`${v.vessel}_${cat.name}_${gl.glCode}`] ? '▼' : '▶'}</span>
                                                <span className="font-mono bg-white px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[10px] text-slate-500 border border-slate-200 shrink-0">[{String(gl.glCode || '')}]</span>
                                                <span className="truncate max-w-[120px] sm:max-w-[200px] text-slate-600" title={String(gl.name || '')}>{String(gl.name || '')}</span>
                                              </td>
                                              <td className="p-2 sm:p-3 text-right text-slate-400 font-medium text-[9px] sm:text-xs">{formatInt(gl.budget)}</td>
                                              <td className="p-2 sm:p-3 text-right font-black text-slate-800 text-[9px] sm:text-xs">{formatInt(gl.actual)}</td>
                                              <td className={`p-2 sm:p-3 text-right font-bold text-[9px] sm:text-xs ${gl.variance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{formatInt(gl.variance)}</td>
                                              <td className="p-2 sm:p-3 text-center text-[9px] sm:text-[10px] text-slate-500 font-bold">{gl.percent.toFixed(0)}%</td>
                                            </tr>
                                            {expandedVesselGLs[`${v.vessel}_${cat.name}_${gl.glCode}`] && (
                                              <tr>
                                                <td colSpan="5" className="p-0 bg-white shadow-inner">
                                                  <div className="pl-6 sm:pl-16 pr-2 sm:pr-4 py-2 sm:py-3 border-l-4" style={{borderLeftColor: COLORS_18[ci % COLORS_18.length]}}>
                                                    <TransactionTable items={gl.items || []} toggleExclude={toggleExclude} borderColor="border-slate-200" readOnly={accessRole === 'viewer'} />
                                                  </div>
                                                </td>
                                              </tr>
                                            )}
                                          </React.Fragment>
                                        ))}
                                      </React.Fragment>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View Yearly Matrix */}
        {currentView === 'yearly' && (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-6 sm:mb-8">
            <div className="overflow-x-auto custom-scrollbar w-full">
              <table className="w-full text-left border-collapse min-w-[900px] lg:min-w-[1200px]">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[9px] sm:text-[10px] border-b tracking-wider font-black">
                  <tr>
                    <th className="p-3 sm:p-4 sticky left-0 z-20 bg-slate-50 border-r w-48 sm:w-80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">Cat / GL</th>
                    {MONTHS.map(m => <th key={m.value} className="p-2 sm:p-3 text-center border-l border-slate-100 min-w-[45px] sm:min-w-[60px]">{m.short}</th>)}
                    <th className="p-2 sm:p-3 text-center border-l bg-slate-200/50 text-slate-800 w-16 sm:w-auto">Bgt</th>
                    <th className="p-2 sm:p-3 text-center border-l bg-slate-200/50 text-slate-900 w-16 sm:w-auto">Act</th>
                    <th className="p-2 sm:p-3 text-center border-l bg-slate-200/50 text-slate-800 w-10 sm:w-auto">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dashboardData.yearlySummary || []).map((cat, idx) => (
                    <React.Fragment key={idx}>
                      <tr onClick={() => toggleYearlyCat(cat.name)} className={`cursor-pointer transition-colors ${expandedYearlyCats[cat.name] ? 'bg-amber-50/30' : 'hover:bg-slate-50'}`}>
                        <td className={`p-3 sm:p-4 font-bold text-[10px] sm:text-sm text-slate-800 sticky left-0 border-r shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] transition-colors ${expandedYearlyCats[cat.name] ? 'bg-amber-50' : 'bg-white'}`}>
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <span className="text-[8px] sm:text-[10px] w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center bg-white border rounded shadow-sm shrink-0">{expandedYearlyCats[cat.name] ? '▼' : '▶'}</span>
                            <span className="truncate max-w-[120px] sm:max-w-[200px]" title={String(cat.name || '')}>{String(cat.name || '')}</span>
                          </div>
                        </td>
                        {(cat.monthsAct || []).map((a, i) => <td key={i} className="p-1.5 sm:p-2 text-center border-l border-slate-50 text-[9px] sm:text-[11px] font-bold text-slate-700">{a > 0 ? formatInt(a) : '-'}</td>)}
                        <td className="p-1.5 sm:p-2 text-right font-bold text-slate-400 border-l bg-slate-50 text-[9px] sm:text-xs">{formatInt(cat.totalBgt)}</td>
                        <td className="p-1.5 sm:p-2 text-right font-black text-slate-900 border-l bg-slate-50 text-[9px] sm:text-xs">{formatInt(cat.totalAct)}</td>
                        <td className="p-1.5 sm:p-2 text-center border-l bg-slate-50">
                          <span className={`text-[8px] sm:text-[10px] font-black px-1 sm:px-1.5 py-0.5 rounded border ${cat.totalAct > cat.totalBgt && cat.totalBgt > 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                            {(cat.totalBgt > 0 ? (cat.totalAct / cat.totalBgt) * 100 : 0).toFixed(0)}%
                          </span>
                        </td>
                      </tr>
                      {expandedYearlyCats[cat.name] && (cat.glsArray || []).map((gl, gi) => (
                        <React.Fragment key={gi}>
                          <tr onClick={(e) => toggleYearlyGL(e, cat.name, gl.glCode)} className="bg-slate-50/50 cursor-pointer text-[9px] sm:text-[10px] hover:bg-slate-100 transition-colors">
                            <td className="p-2 sm:p-2 pl-6 sm:pl-10 sticky left-0 bg-white border-r shadow-sm flex items-center gap-1 sm:gap-2 overflow-hidden">
                              <span className="text-[7px] sm:text-[8px] opacity-50 shrink-0">{expandedYearlyGLs[`${cat.name}_${gl.glCode}`] ? '▼' : '▶'}</span>
                              <span className="font-mono text-slate-400 shrink-0">[{String(gl.glCode || '')}]</span>
                              <span className="truncate text-slate-600 font-medium max-w-[80px] sm:max-w-[150px]" title={String(gl.name || '')}>{String(gl.name || '')}</span>
                            </td>
                            {(gl.monthsAct || []).map((a, mi) => <td key={mi} className="p-1 text-center border-l border-slate-100/50 text-slate-500">{a > 0 ? formatInt(a) : '-'}</td>)}
                            <td className="p-1 text-right border-l font-bold text-slate-300">{formatInt(gl.totalBgt)}</td>
                            <td className="p-1 text-right border-l font-black text-slate-700">{formatInt(gl.totalAct)}</td>
                            <td className="p-1 text-center border-l text-slate-400">{(gl.totalBgt > 0 ? (gl.totalAct / gl.totalBgt) * 100 : 0).toFixed(0)}%</td>
                          </tr>
                          {expandedYearlyGLs[`${cat.name}_${gl.glCode}`] && (
                            <tr>
                              <td colSpan="16" className="p-0 bg-white border-b border-slate-100">
                                <TransactionTable items={gl.items || []} toggleExclude={toggleExclude} borderColor="border-amber-400" readOnly={accessRole === 'viewer'} />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View Monthly Graph */}
        {currentView === 'graph_monthly' && (
          <div className="w-full flex flex-col items-center">
            {!graphSelectedVessel ? (
                <div className="p-8 text-slate-400 font-bold italic border-2 border-dashed border-slate-200 rounded-2xl w-full text-center mt-4">
                    ไม่พบข้อมูล Vessel กรุณาตรวจสอบการอัปโหลดข้อมูล หรือการเลือก Filter
                </div>
            ) : (
                <BarChart 
                    data={monthlyGraphData} 
                    xAxisKey="month" 
                    bar1Key="budget" 
                    bar2Key="actual" 
                    title={`เปรียบเทียบงบประมาณ vs เบิกจ่ายจริง รายเดือน : ${graphSelectedVessel}`}
                />
            )}
          </div>
        )}

        {/* View Yearly Graph */}
        {currentView === 'graph_yearly' && (
          <div className="w-full flex flex-col items-center">
            {yearlyGraphData.length === 0 ? (
                <div className="p-8 text-slate-400 font-bold italic border-2 border-dashed border-slate-200 rounded-2xl w-full text-center mt-4">
                    ไม่พบข้อมูล กรุณาตรวจสอบตัวกรองด้านบน
                </div>
            ) : (
                <BarChart 
                    data={yearlyGraphData} 
                    xAxisKey="shortVessel" 
                    bar1Key="budget" 
                    bar2Key="actual" 
                    title={`เปรียบเทียบงบประมาณ vs เบิกจ่ายจริง รายปี (${selectedYear}) แยกตาม Vessel`}
                />
            )}
          </div>
        )}
        </div> {/* Closes Scrollable Content Area */}
      </div> {/* Closes Main Content Area Wrapper */}
      
      {/* Mobile Bottom Nav (Visible only on mobile devices) */}
      {/* Absolute fixed navigation matching iOS tab bar behavior */}
      <div className="md:hidden bg-slate-900 text-slate-400 h-[70px] fixed bottom-0 left-0 w-full z-50 flex justify-around items-center shadow-[0_-10px_20px_rgba(0,0,0,0.15)] pb-1 border-t border-slate-800">
        {['admin', 'superadmin'].includes(accessRole) && (
            <button onClick={() => setCurrentView('data')} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${currentView === 'data' ? 'text-indigo-400' : 'hover:text-slate-200'}`}>
               <span className="text-xl leading-none">📂</span><span className="text-[10px] font-bold">Data</span>
            </button>
        )}
        <button onClick={() => setCurrentView('vessel')} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${currentView === 'vessel' ? 'text-blue-400' : 'hover:text-slate-200'}`}>
           <span className="text-xl leading-none">🚢</span><span className="text-[10px] font-bold">Vessel</span>
        </button>
        <button onClick={() => setCurrentView('yearly')} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${currentView === 'yearly' ? 'text-blue-400' : 'hover:text-slate-200'}`}>
           <span className="text-xl leading-none">📅</span><span className="text-[10px] font-bold">Matrix</span>
        </button>
        <button onClick={() => setCurrentView('graph_monthly')} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${currentView === 'graph_monthly' ? 'text-blue-400' : 'hover:text-slate-200'}`}>
           <span className="text-xl leading-none">📊</span><span className="text-[10px] font-bold">Graph M.</span>
        </button>
        <button onClick={() => setCurrentView('graph_yearly')} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${currentView === 'graph_yearly' ? 'text-blue-400' : 'hover:text-slate-200'}`}>
           <span className="text-xl leading-none">📈</span><span className="text-[10px] font-bold">Graph Y.</span>
        </button>
        {accessRole === 'superadmin' && (
            <button onClick={() => { setTempAdminPwd(adminPwd); setTempViewerPwd(viewerPwd); setShowPwdModal(true); }} className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 pt-1 ${showPwdModal ? 'text-amber-400' : 'hover:text-slate-200'}`}>
               <span className="text-xl leading-none">🔑</span><span className="text-[10px] font-bold">Pwd</span>
            </button>
        )}
      </div>

      {/* --- MODALS --- */}
      {/* Password Settings Modal for SuperAdmin */}
      {showPwdModal && accessRole === 'superadmin' && (
        <div className="fixed inset-0 w-full h-screen bg-slate-900/60 flex justify-center items-center z-[9999] backdrop-blur-sm p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-6 sm:p-8 w-full sm:w-3/4 md:w-1/2 lg:w-1/3 shadow-2xl scale-up">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center text-2xl sm:text-3xl mx-auto mb-3 sm:mb-4 shadow-sm">🔑</div>
            <h3 className="text-lg sm:text-xl font-black text-center text-slate-900 mb-1 sm:mb-2">ตั้งค่ารหัสผ่านระบบ</h3>
            <p className="text-center text-slate-500 mb-4 sm:mb-6 font-medium text-[10px] sm:text-sm">การเปลี่ยนแปลงจะถูกบันทึกลงฐานข้อมูล</p>
            
            <div className="flex flex-col gap-4 sm:gap-5 mb-6 sm:mb-8">
                <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 sm:mb-1.5 uppercase tracking-wider">รหัสผ่าน Admin <span className="lowercase text-[9px] sm:text-[10px] text-emerald-500">(แก้ไข/อัปโหลดได้)</span></label>
                    <input type="text" value={tempAdminPwd} onChange={(e) => setTempAdminPwd(e.target.value)} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-sm sm:text-base text-slate-800 transition-all" />
                </div>
                <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 sm:mb-1.5 uppercase tracking-wider">รหัสผ่าน Viewer <span className="lowercase text-[9px] sm:text-[10px] text-blue-500">(ดูได้อย่างเดียว)</span></label>
                    <input type="text" value={tempViewerPwd} onChange={(e) => setTempViewerPwd(e.target.value)} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-sm sm:text-base text-slate-800 transition-all" />
                </div>
            </div>

            <div className="flex gap-2 sm:gap-3">
              <button onClick={() => setShowPwdModal(false)} className="flex-1 px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-100 text-slate-600 rounded-xl sm:rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95 text-xs sm:text-sm">ยกเลิก</button>
              <button onClick={() => {
                  saveStateToCloud({ adminPwd: tempAdminPwd, viewerPwd: tempViewerPwd });
                  setAdminPwd(tempAdminPwd);
                  setViewerPwd(tempViewerPwd);
                  setShowPwdModal(false);
              }} className="flex-1 px-4 sm:px-6 py-3 sm:py-3.5 bg-amber-500 text-white rounded-xl sm:rounded-2xl font-bold shadow-lg hover:bg-amber-600 transition-all active:scale-95 text-xs sm:text-sm">บันทึกรหัสผ่าน</button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && ['admin', 'superadmin'].includes(accessRole) && (
        <div className="fixed inset-0 w-full h-screen bg-slate-900/60 flex justify-center items-center z-[9999] backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-6 sm:p-8 w-full sm:w-3/4 md:w-1/2 lg:w-1/3 text-center shadow-2xl scale-up">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center text-2xl sm:text-3xl mx-auto mb-3 sm:mb-4 animate-bounce">⚠️</div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-1 sm:mb-2">ยืนยันการล้างข้อมูล</h3>
            <p className="text-slate-500 text-xs sm:text-sm mb-6 sm:mb-8 font-medium">ข้อมูลที่บันทึกไว้ใน Cloud ทั้งหมดจะถูกลบถาวร <br className="hidden sm:block"/> ไม่สามารถกู้คืนได้ภายหลัง</p>
            <div className="flex gap-2 sm:gap-3">
              <button onClick={() => setShowResetConfirm(false)} className="flex-1 px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-100 text-slate-600 rounded-xl sm:rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95 text-xs sm:text-sm">ยกเลิก</button>
              <button onClick={handleRefresh} className="flex-1 px-4 sm:px-6 py-3 sm:py-3.5 bg-rose-600 text-white rounded-xl sm:rounded-2xl font-bold shadow-lg hover:bg-rose-700 transition-all active:scale-95 text-xs sm:text-sm">ล้างข้อมูล</button>
            </div>
          </div>
        </div>
      )}

      {showVesselMapModal && ['admin', 'superadmin'].includes(accessRole) && (
        <div className="fixed inset-0 w-full h-screen bg-slate-900/70 flex justify-center items-center z-[9999] backdrop-blur-sm p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-[2rem] w-full h-full flex flex-col overflow-hidden shadow-2xl animate-slideUp">
            <div className="p-3 sm:p-6 border-b flex justify-between items-center bg-white shrink-0">
              <div>
                <h2 className="text-sm sm:text-xl font-black text-slate-800 flex items-center gap-1.5 sm:gap-2">🔗 Vessel Map Setup</h2>
                <p className="text-[9px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 font-medium italic">จับคู่ชื่อ Vessel ระหว่างระบบเบิกจ่ายกับงบประมาณ</p>
              </div>
              <button onClick={() => setShowVesselMapModal(false)} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-all text-slate-400 hover:text-slate-600 font-bold active:scale-90 shrink-0">✕</button>
            </div>
            <div className="flex overflow-x-auto bg-slate-50 border-b px-2 sm:px-4 hide-scrollbar shrink-0">
              {MONTHS.map(m => (
                <button key={m.value} onClick={() => setMapMonthTab(m.value)} className={`flex flex-col items-center min-w-[50px] sm:min-w-[85px] py-2 sm:py-3.5 font-bold text-[10px] sm:text-xs border-b-[3px] transition-all ${mapMonthTab === m.value ? 'border-blue-600 text-blue-700 bg-blue-100/50' : 'text-slate-400 hover:text-slate-600'}`}>
                  <span>{m.short}</span>
                  {unmappedPerMonth[m.value] > 0 && <span className="bg-rose-500 text-white px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] mt-0.5 sm:mt-1 shadow-sm animate-pulse">{unmappedPerMonth[m.value]}</span>}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-0 bg-slate-50/30 custom-scrollbar overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[500px] sm:min-w-[700px]">
                <thead className="sticky top-0 bg-slate-100 z-10 border-b shadow-sm">
                  <tr className="text-[9px] sm:text-[10px] uppercase text-slate-500 font-black">
                    <th className="p-2 sm:p-4 pl-3 sm:pl-6 w-1/2">ชื่อในไฟล์เบิกจ่าย (Tracking/SLoc)</th>
                    <th className="p-2 sm:p-4 pr-3 sm:pr-6 w-1/2">จับคู่กับชื่อเรือ (Budget)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {Object.keys(rawVesselLists.actualMapByMonth[mapMonthTab] || {}).length === 0 ? (
                    <tr><td colSpan="2" className="p-10 sm:p-20 text-center text-slate-400 italic font-medium text-xs sm:text-sm">ไม่มีข้อมูลในเดือนนี้</td></tr>
                  ) : Object.keys(rawVesselLists.actualMapByMonth[mapMonthTab] || {}).sort().map(actual => {
                    const exact = (rawVesselLists.globalBudgetsByMonth[mapMonthTab] || []).includes(actual);
                    const mapped = vesselMap[mapMonthTab]?.[actual];
                    const isIg = mapped === '__IGNORE__';
                    const items = rawVesselLists.actualMapByMonth[mapMonthTab][actual];
                    const currentVal = isIg ? '__IGNORE__' : (mapped || (exact ? actual : ''));

                    return (
                      <React.Fragment key={actual}>
                        <tr className={`transition-colors ${!exact && !mapped && !isIg ? 'bg-amber-50/40' : 'hover:bg-slate-50'} ${isIg ? 'opacity-50' : ''}`}>
                          <td className="p-2 sm:p-3 pl-3 sm:pl-6">
                            <div className="flex items-center gap-1.5 sm:gap-3">
                              <button onClick={() => toggleMapRow(mapMonthTab, actual)} className={`w-5 h-5 sm:w-6 sm:h-6 border rounded-full text-[7px] sm:text-[8px] flex items-center justify-center transition-colors bg-white ${expandedMapRows[`${mapMonthTab}_${actual}`] ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-slate-400'}`}>
                                {expandedMapRows[`${mapMonthTab}_${actual}`] ? '▼' : '▶'}
                              </button>
                              <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 overflow-hidden w-full">
                                <span className={`font-black text-[10px] sm:text-[13px] tracking-tight truncate max-w-[150px] sm:max-w-none ${isIg ? 'line-through text-slate-400' : 'text-slate-800'}`}>{String(actual || '')}</span>
                                <span className="text-[8px] sm:text-[9px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded border border-slate-200 w-fit shrink-0">{(items || []).length} logs</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-2 sm:p-3 pr-3 sm:pr-6">
                            <div className="flex gap-1.5 sm:gap-2 items-center">
                              <button onClick={() => toggleIgnoreVesselMap(mapMonthTab, actual)} className={`w-7 h-7 sm:w-9 sm:h-9 border rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm transition-all active:scale-90 shrink-0 text-xs sm:text-base ${isIg ? 'bg-rose-100 border-rose-300 text-rose-600' : 'bg-white border-slate-200 text-slate-300 hover:text-rose-500 hover:border-rose-200'}`} title={isIg ? 'Unignore' : 'Ignore (Not our vessel)'}>{isIg ? '↩️' : '🚫'}</button>
                              <select value={currentVal} onChange={(e) => handleVesselMapChange(mapMonthTab, actual, e.target.value)} disabled={isIg} className={`flex-1 p-1.5 sm:p-2 border rounded-lg sm:rounded-xl text-[10px] sm:text-sm font-bold appearance-none shadow-sm transition-all focus:ring-2 focus:ring-blue-100 outline-none truncate ${!currentVal ? 'border-amber-300 bg-amber-50/30 text-amber-800' : 'border-slate-200 text-slate-800 bg-white'}`}>
                                <option value="">-- รอการจับคู่ --</option>
                                <option value="__IGNORE__" disabled>🚫 ข้อมูลถูกตัดทิ้ง (ใช้ปุ่มด้านข้าง)</option>
                                {(rawVesselLists.globalBudgetsByMonth[mapMonthTab] || []).map(b => <option key={b} value={b}>🚢 {String(b || '')}</option>)}
                              </select>
                            </div>
                          </td>
                        </tr>
                        {expandedMapRows[`${mapMonthTab}_${actual}`] && (
                          <tr>
                            <td colSpan="2" className="p-0 bg-slate-50/50">
                              <div className="pl-2 sm:pl-16 pr-2 sm:pr-6 py-2 sm:py-3">
                                <TransactionTable items={items || []} toggleExclude={toggleExclude} borderColor="border-blue-400" readOnly={true} />
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-3 sm:p-5 border-t bg-white flex justify-end shrink-0"><button onClick={() => setShowVesselMapModal(false)} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-10 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl font-black shadow-lg shadow-blue-500/30 transition-all active:scale-95 text-xs sm:text-sm uppercase tracking-wider">บันทึกข้อมูลและปิด</button></div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { height: 4px; width: 4px; }
        @media (min-width: 640px) { .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-slideUp { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
      `}} />
    </div>
  );
}