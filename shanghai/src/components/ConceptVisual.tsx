import React from 'react';

export interface ConceptVisualProps {
  visualKey?: string;
  subject?: 'math' | 'science' | 'chinese' | 'english';
  className?: string;
}

const DEFAULT_BY_SUBJECT: Record<string, string> = {
  math: 'math-generic',
  science: 'sci-generic',
  chinese: 'cn-generic',
  english: 'en-generic',
};

function renderIllustration(key: string): React.ReactNode {
  switch (key) {
    /* ==================== 数学 ==================== */
    case 'math-order-tree':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="运算顺序阶梯树">
          <rect width="360" height="220" rx="22" fill="#e8f3ff" />
          <circle cx="315" cy="36" r="22" fill="#ffe082" opacity="0.7" />
          {/* Trunk */}
          <rect x="166" y="148" width="28" height="48" rx="8" fill="#c98952" />
          {/* Tier 3: bottom */}
          <rect x="56" y="138" width="248" height="44" rx="18" fill="#63b3ed" />
          <text x="180" y="166" textAnchor="middle" fontSize="18" fontWeight="900" fill="#ffffff">③ 最后：＋ / −（左到右）</text>
          {/* Tier 2: middle */}
          <rect x="86" y="84" width="188" height="44" rx="18" fill="#2589f5" />
          <text x="180" y="112" textAnchor="middle" fontSize="18" fontWeight="900" fill="#ffffff">② 然后：× / ÷</text>
          {/* Tier 1: top priority */}
          <rect x="112" y="28" width="136" height="46" rx="18" fill="#ff7043" />
          <text x="180" y="57" textAnchor="middle" fontSize="19" fontWeight="900" fill="#ffffff">① 先算 ( )</text>
        </svg>
      );

    case 'math-balance':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="天平平衡等式">
          <rect width="360" height="220" rx="22" fill="#eaf5ff" />
          {/* Base */}
          <path d="M140 190 L220 190 L200 172 L160 172 Z" fill="#1563bc" />
          <rect x="174" y="68" width="12" height="106" rx="6" fill="#2589f5" />
          {/* Pivot */}
          <circle cx="180" cy="68" r="10" fill="#f4b218" stroke="#bd8305" strokeWidth="3" />
          {/* Beam */}
          <rect x="58" y="62" width="244" height="10" rx="5" fill="#1563bc" />
          {/* Left pan */}
          <line x1="88" y1="72" x2="64" y2="128" stroke="#6e6355" strokeWidth="3" />
          <line x1="88" y1="72" x2="112" y2="128" stroke="#6e6355" strokeWidth="3" />
          <path d="M46 128 Q88 150 130 128 Z" fill="#f4b218" />
          <rect x="58" y="96" width="26" height="26" rx="6" fill="#ff6b35" />
          <rect x="90" y="96" width="26" height="26" rx="6" fill="#ff6b35" />
          <text x="88" y="168" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1563bc">左边 3 + 3</text>
          {/* Right pan */}
          <line x1="272" y1="72" x2="248" y2="128" stroke="#6e6355" strokeWidth="3" />
          <line x1="272" y1="72" x2="296" y2="128" stroke="#6e6355" strokeWidth="3" />
          <path d="M230 128 Q272 150 314 128 Z" fill="#f4b218" />
          <circle cx="272" cy="108" r="20" fill="#20a464" />
          <text x="272" y="114" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">6</text>
          <text x="272" y="168" textAnchor="middle" fontSize="15" fontWeight="800" fill="#147a48">右边 6</text>
          <text x="180" y="42" textAnchor="middle" fontSize="22" fontWeight="900" fill="#1563bc">＝ 相等平衡</text>
        </svg>
      );

    case 'math-place-value':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="数位积木百十个">
          <rect width="360" height="220" rx="22" fill="#edf4ff" />
          {/* Hundreds block */}
          <rect x="34" y="48" width="96" height="96" rx="10" fill="#2589f5" stroke="#1563bc" strokeWidth="3" />
          <g stroke="#93c5fd" strokeWidth="1.5" opacity="0.8">
            <line x1="58" y1="48" x2="58" y2="144" /><line x1="82" y1="48" x2="82" y2="144" /><line x1="106" y1="48" x2="106" y2="144" />
            <line x1="34" y1="72" x2="130" y2="72" /><line x1="34" y1="96" x2="130" y2="96" /><line x1="34" y1="120" x2="130" y2="120" />
          </g>
          <text x="82" y="176" textAnchor="middle" fontSize="17" fontWeight="900" fill="#1563bc">百位 (100)</text>
          {/* Tens sticks */}
          <rect x="166" y="54" width="22" height="90" rx="6" fill="#20a464" stroke="#147a48" strokeWidth="2.5" />
          <rect x="198" y="54" width="22" height="90" rx="6" fill="#20a464" stroke="#147a48" strokeWidth="2.5" />
          <text x="193" y="176" textAnchor="middle" fontSize="17" fontWeight="900" fill="#147a48">十位 (20)</text>
          {/* Ones cubes */}
          <rect x="260" y="114" width="26" height="26" rx="6" fill="#f5931e" stroke="#c66e08" strokeWidth="2.5" />
          <rect x="294" y="114" width="26" height="26" rx="6" fill="#f5931e" stroke="#c66e08" strokeWidth="2.5" />
          <rect x="277" y="80" width="26" height="26" rx="6" fill="#f5931e" stroke="#c66e08" strokeWidth="2.5" />
          <text x="290" y="176" textAnchor="middle" fontSize="17" fontWeight="900" fill="#c66e08">个位 (3)</text>
          <text x="180" y="34" textAnchor="middle" fontSize="20" fontWeight="900" fill="#2b2620">100 + 20 + 3 = 123</text>
        </svg>
      );

    case 'math-clock-calendar':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="时钟与日历">
          <rect width="360" height="220" rx="22" fill="#eef6ff" />
          {/* Clock */}
          <circle cx="115" cy="112" r="68" fill="#ffffff" stroke="#2589f5" strokeWidth="7" />
          <circle cx="115" cy="112" r="5" fill="#1563bc" />
          <text x="115" y="64" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">12</text>
          <text x="163" y="118" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">3</text>
          <text x="115" y="168" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">6</text>
          <text x="67" y="118" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">9</text>
          <line x1="115" y1="112" x2="115" y2="74" stroke="#e24a3b" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="115" y1="112" x2="148" y2="112" stroke="#1563bc" strokeWidth="4" strokeLinecap="round" />
          {/* Calendar */}
          <rect x="212" y="54" width="110" height="114" rx="14" fill="#fff" stroke="#f5931e" strokeWidth="4" />
          <rect x="212" y="54" width="110" height="32" rx="10" fill="#f5931e" />
          <text x="267" y="76" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">日 历</text>
          <text x="267" y="132" textAnchor="middle" fontSize="40" fontWeight="900" fill="#2b2620">31</text>
          <text x="267" y="156" textAnchor="middle" fontSize="13" fontWeight="800" fill="#c66e08">大月31天</text>
        </svg>
      );

    case 'math-area-grid':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="面积方格纸">
          <rect width="360" height="220" rx="22" fill="#e8f3ff" />
          <rect x="78" y="48" width="204" height="116" rx="10" fill="#93c5fd" stroke="#1563bc" strokeWidth="4" />
          <g stroke="#ffffff" strokeWidth="2.5">
            <line x1="129" y1="48" x2="129" y2="164" />
            <line x1="180" y1="48" x2="180" y2="164" />
            <line x1="231" y1="48" x2="231" y2="164" />
            <line x1="78" y1="87" x2="282" y2="87" />
            <line x1="78" y1="126" x2="282" y2="126" />
          </g>
          <rect x="78" y="48" width="51" height="39" fill="#f4b218" opacity="0.88" />
          <text x="103" y="73" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">1格</text>
          <text x="180" y="34" textAnchor="middle" fontSize="17" fontWeight="900" fill="#1563bc">长 = 4 格</text>
          <text x="48" y="112" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1563bc">宽=3</text>
          <text x="180" y="194" textAnchor="middle" fontSize="18" fontWeight="900" fill="#1563bc">面积 = 4 × 3 = 12 格</text>
        </svg>
      );

    case 'math-fraction-pie':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="分数披萨切块">
          <rect width="360" height="220" rx="22" fill="#fff6e8" />
          <circle cx="132" cy="112" r="72" fill="#ffe0a3" stroke="#d9822b" strokeWidth="5" />
          {/* Highlighted 1/4 slice */}
          <path d="M132 112 L132 40 A72 72 0 0 1 204 112 Z" fill="#e24a3b" stroke="#b53225" strokeWidth="3" />
          <line x1="132" y1="40" x2="132" y2="184" stroke="#b53225" strokeWidth="3" />
          <line x1="60" y1="112" x2="204" y2="112" stroke="#b53225" strokeWidth="3" />
          <circle cx="160" cy="84" r="6" fill="#ffd166" />
          <circle cx="176" cy="96" r="5" fill="#ffd166" />
          {/* Fraction label */}
          <text x="275" y="96" textAnchor="middle" fontSize="42" fontWeight="900" fill="#e24a3b">1</text>
          <line x1="242" y1="108" x2="308" y2="108" stroke="#2b2620" strokeWidth="5" strokeLinecap="round" />
          <text x="275" y="150" textAnchor="middle" fontSize="42" fontWeight="900" fill="#1563bc">4</text>
          <text x="275" y="182" textAnchor="middle" fontSize="14" fontWeight="800" fill="#6e6355">4份中的1份</text>
        </svg>
      );

    case 'math-measure-ruler':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="刻度尺测量长度">
          <rect width="360" height="220" rx="22" fill="#e9f4ff" />
          {/* Pencil */}
          <rect x="64" y="64" width="180" height="26" rx="6" fill="#f4b218" stroke="#bd8305" strokeWidth="2.5" />
          <polygon points="244,64 274,77 244,90" fill="#fde3b8" stroke="#bd8305" strokeWidth="2" />
          <polygon points="264,73 274,77 264,81" fill="#3a2318" />
          {/* Ruler */}
          <rect x="44" y="114" width="272" height="58" rx="10" fill="#ffffff" stroke="#2589f5" strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5, 6].map((n) => {
            const x = 64 + n * 38;
            return (
              <g key={n}>
                <line x1={x} y1="114" x2={x} y2="136" stroke="#1563bc" strokeWidth="3" />
                <text x={x} y="158" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1563bc">
                  {n}
                </text>
              </g>
            );
          })}
          <text x="180" y="198" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">对齐 0 刻度，读出终点长度</text>
        </svg>
      );

    /* ==================== 科学 ==================== */
    case 'sci-water-states':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="水的三态冰水蒸气">
          <rect width="360" height="220" rx="22" fill="#e5f7ee" />
          {/* Ice */}
          <rect x="28" y="70" width="84" height="72" rx="16" fill="#b3e5fc" stroke="#0288d1" strokeWidth="4" />
          <rect x="44" y="84" width="18" height="18" rx="4" fill="#ffffff" opacity="0.7" />
          <text x="70" y="168" textAnchor="middle" fontSize="17" fontWeight="900" fill="#0277bd">冰（固态）</text>
          {/* Arrow 1 */}
          <path d="M118 106 L136 106" stroke="#20a464" strokeWidth="5" strokeLinecap="round" />
          <polygon points="134,98 148,106 134,114" fill="#20a464" />
          {/* Water drop */}
          <path d="M182 56 C182 56 218 98 218 122 A36 36 0 1 1 146 122 C146 98 182 56 182 56 Z" fill="#29b6f6" stroke="#0288d1" strokeWidth="3.5" />
          <text x="182" y="168" textAnchor="middle" fontSize="17" fontWeight="900" fill="#0288d1">水（液态）</text>
          {/* Arrow 2 */}
          <path d="M222 106 L240 106" stroke="#f5931e" strokeWidth="5" strokeLinecap="round" />
          <polygon points="238,98 252,106 238,114" fill="#f5931e" />
          {/* Steam */}
          <path d="M276 130 Q268 110 278 96 Q288 82 276 66" fill="none" stroke="#90a4ae" strokeWidth="6" strokeLinecap="round" />
          <path d="M298 134 Q290 112 300 94 Q310 78 298 62" fill="none" stroke="#78909c" strokeWidth="6" strokeLinecap="round" />
          <path d="M318 126 Q312 108 320 96 Q328 84 318 70" fill="none" stroke="#b0bec5" strokeWidth="5" strokeLinecap="round" />
          <text x="298" y="168" textAnchor="middle" fontSize="17" fontWeight="900" fill="#546e7a">水蒸气</text>
          <text x="180" y="34" textAnchor="middle" fontSize="19" fontWeight="900" fill="#147a48">受热升华/蒸发 · 遇冷凝固</text>
        </svg>
      );

    case 'sci-thermometer':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="温度计刻度">
          <rect width="360" height="220" rx="22" fill="#e8f8f0" />
          {/* Body */}
          <rect x="116" y="24" width="38" height="134" rx="19" fill="#ffffff" stroke="#147a48" strokeWidth="4" />
          {/* Liquid */}
          <rect x="128" y="72" width="14" height="90" rx="7" fill="#e24a3b" />
          <circle cx="135" cy="172" r="24" fill="#e24a3b" stroke="#b53225" strokeWidth="3" />
          {/* Ticks */}
          <line x1="158" y1="54" x2="178" y2="54" stroke="#147a48" strokeWidth="3" />
          <text x="234" y="60" textAnchor="middle" fontSize="18" fontWeight="900" fill="#e24a3b">100℃ 沸腾</text>
          <line x1="158" y1="98" x2="178" y2="98" stroke="#147a48" strokeWidth="3" />
          <text x="232" y="104" textAnchor="middle" fontSize="18" fontWeight="900" fill="#f5931e">25℃ 温暖</text>
          <line x1="158" y1="140" x2="178" y2="140" stroke="#147a48" strokeWidth="3" />
          <text x="230" y="146" textAnchor="middle" fontSize="18" fontWeight="900" fill="#2589f5">0℃ 结冰</text>
        </svg>
      );

    case 'sci-air-wind':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="空气流动形成风">
          <rect width="360" height="220" rx="22" fill="#e6f7f5" />
          {/* Clouds */}
          <path d="M58 92 A22 22 0 0 1 92 74 A28 28 0 0 1 142 84 A20 20 0 0 1 138 118 L64 118 A20 20 0 0 1 58 92 Z" fill="#ffffff" stroke="#80cbc4" strokeWidth="3" />
          {/* Wind swirls */}
          <path d="M126 112 L252 112 Q272 112 272 94 Q272 78 254 78" fill="none" stroke="#20a464" strokeWidth="7" strokeLinecap="round" />
          <path d="M98 140 L276 140 Q296 140 296 158 Q296 174 278 174" fill="none" stroke="#26a69a" strokeWidth="7" strokeLinecap="round" />
          <path d="M150 166 L236 166" fill="none" stroke="#4db6ac" strokeWidth="6" strokeLinecap="round" />
          <text x="180" y="42" textAnchor="middle" fontSize="20" fontWeight="900" fill="#147a48">空气流动起来就是风</text>
        </svg>
      );

    case 'sci-plant-parts':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="植物根茎叶花">
          <rect width="360" height="220" rx="22" fill="#e7f7ec" />
          {/* Soil */}
          <rect x="34" y="156" width="292" height="42" rx="14" fill="#c99a6b" />
          {/* Roots */}
          <path d="M180 156 Q168 176 148 188 M180 156 Q180 180 180 192 M180 156 Q194 176 212 188" fill="none" stroke="#fff3e2" strokeWidth="4" strokeLinecap="round" />
          {/* Stem */}
          <rect x="174" y="72" width="12" height="86" rx="6" fill="#20a464" />
          {/* Leaves */}
          <ellipse cx="144" cy="116" rx="30" ry="14" transform="rotate(-24 144 116)" fill="#4caf50" />
          <ellipse cx="216" cy="108" rx="30" ry="14" transform="rotate(24 216 108)" fill="#66bb6a" />
          {/* Flower */}
          <circle cx="180" cy="44" r="14" fill="#ff7043" />
          <circle cx="160" cy="56" r="14" fill="#ff8a65" />
          <circle cx="200" cy="56" r="14" fill="#ff8a65" />
          <circle cx="166" cy="74" r="14" fill="#ff8a65" />
          <circle cx="194" cy="74" r="14" fill="#ff8a65" />
          <circle cx="180" cy="59" r="13" fill="#f4b218" />
          {/* Labels */}
          <text x="272" y="64" fontSize="16" fontWeight="900" fill="#e24a3b">花</text>
          <text x="272" y="114" fontSize="16" fontWeight="900" fill="#147a48">叶</text>
          <text x="90" y="142" fontSize="16" fontWeight="900" fill="#147a48">茎</text>
          <text x="272" y="182" fontSize="16" fontWeight="900" fill="#fff">根</text>
        </svg>
      );

    case 'sci-materials':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="木头金属塑料材料">
          <rect width="360" height="220" rx="22" fill="#e8f6ef" />
          <rect x="34" y="66" width="84" height="84" rx="18" fill="#c98952" stroke="#8d5524" strokeWidth="3.5" />
          <text x="76" y="115" textAnchor="middle" fontSize="28">🪵</text>
          <text x="76" y="176" textAnchor="middle" fontSize="16" fontWeight="900" fill="#6b4423">木头</text>

          <rect x="138" y="66" width="84" height="84" rx="18" fill="#cfd8dc" stroke="#546e7a" strokeWidth="3.5" />
          <text x="180" y="115" textAnchor="middle" fontSize="28">🔩</text>
          <text x="180" y="176" textAnchor="middle" fontSize="16" fontWeight="900" fill="#455a64">金属</text>

          <rect x="242" y="66" width="84" height="84" rx="18" fill="#b3e5fc" stroke="#0288d1" strokeWidth="3.5" />
          <text x="284" y="115" textAnchor="middle" fontSize="28">🧴</text>
          <text x="284" y="176" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0277bd">塑料</text>
          <text x="180" y="38" textAnchor="middle" fontSize="19" fontWeight="900" fill="#147a48">不同材料有不同本领</text>
        </svg>
      );

    /* ==================== 语文 ==================== */
    case 'cn-metaphor-person':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="比喻与拟人魔法">
          <rect width="360" height="220" rx="22" fill="#fdebe8" />
          {/* Left: Metaphor */}
          <rect x="28" y="54" width="136" height="120" rx="20" fill="#ffffff" stroke="#e24a3b" strokeWidth="3.5" />
          <text x="96" y="106" textAnchor="middle" fontSize="34">🌙  ≈  🍌</text>
          <text x="96" y="144" textAnchor="middle" fontSize="17" fontWeight="900" fill="#b53225">比喻：像什么</text>
          {/* Right: Personification */}
          <rect x="196" y="54" width="136" height="120" rx="20" fill="#ffffff" stroke="#f5931e" strokeWidth="3.5" />
          <text x="264" y="106" textAnchor="middle" fontSize="34">🌻😊</text>
          <text x="264" y="144" textAnchor="middle" fontSize="17" fontWeight="900" fill="#c66e08">拟人：会说话笑</text>
          <text x="180" y="34" textAnchor="middle" fontSize="19" fontWeight="900" fill="#b53225">修辞小魔法</text>
        </svg>
      );

    case 'cn-poetry-scene':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="古诗山水意境">
          <rect width="360" height="220" rx="22" fill="#fff2ec" />
          {/* Sun / Moon */}
          <circle cx="272" cy="58" r="24" fill="#ffb74d" />
          {/* Distant mountains */}
          <path d="M24 164 L112 72 L188 142 L252 88 L336 164 Z" fill="#e5989b" opacity="0.7" />
          <path d="M24 180 L96 112 L172 174 L248 122 L336 180 Z" fill="#b56576" opacity="0.82" />
          {/* Water */}
          <rect x="24" y="168" width="312" height="30" rx="12" fill="#8ecae6" />
          <text x="180" y="190" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1d3557">读诗先想象一幅画</text>
        </svg>
      );

    case 'cn-five-senses':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="五官观察法">
          <rect width="360" height="220" rx="22" fill="#fdebe8" />
          <text x="180" y="36" textAnchor="middle" fontSize="19" fontWeight="900" fill="#b53225">五官观察小雷达</text>
          {[
            { x: 64, y: 112, icon: '👀', label: '看' },
            { x: 122, y: 112, icon: '👂', label: '听' },
            { x: 180, y: 112, icon: '👃', label: '闻' },
            { x: 238, y: 112, icon: '👅', label: '尝' },
            { x: 296, y: 112, icon: '✋', label: '摸' },
          ].map((item) => (
            <g key={item.label}>
              <circle cx={item.x} cy={item.y} r="26" fill="#ffffff" stroke="#e24a3b" strokeWidth="3" />
              <text x={item.x} y={item.y + 8} textAnchor="middle" fontSize="24">{item.icon}</text>
              <text x={item.x} y={item.y + 52} textAnchor="middle" fontSize="16" fontWeight="900" fill="#b53225">{item.label}</text>
            </g>
          ))}
        </svg>
      );

    case 'cn-story-arc':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="故事山脉起承转合">
          <rect width="360" height="220" rx="22" fill="#fdeee9" />
          <path d="M40 164 Q112 152 178 66 Q244 152 320 164" fill="none" stroke="#e24a3b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="52" cy="162" r="10" fill="#f5931e" />
          <text x="52" y="192" textAnchor="middle" fontSize="15" fontWeight="900" fill="#b53225">开头</text>
          <circle cx="178" cy="66" r="12" fill="#e24a3b" />
          <text x="178" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#b53225">高潮 / 困难</text>
          <circle cx="308" cy="162" r="10" fill="#20a464" />
          <text x="308" y="192" textAnchor="middle" fontSize="15" fontWeight="900" fill="#147a48">结尾</text>
        </svg>
      );

    case 'cn-diary':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="观察日记本">
          <rect width="360" height="220" rx="22" fill="#fff0eb" />
          <rect x="86" y="34" width="188" height="154" rx="18" fill="#ffffff" stroke="#e24a3b" strokeWidth="4" />
          <rect x="106" y="54" width="148" height="26" rx="8" fill="#fdebe8" />
          <text x="180" y="72" textAnchor="middle" fontSize="14" fontWeight="900" fill="#b53225">日期 · 星期 · 天气 ☀️</text>
          <line x1="108" y1="106" x2="252" y2="106" stroke="#f0c4be" strokeWidth="4" strokeLinecap="round" />
          <line x1="108" y1="132" x2="238" y2="132" stroke="#f0c4be" strokeWidth="4" strokeLinecap="round" />
          <line x1="108" y1="158" x2="220" y2="158" stroke="#f0c4be" strokeWidth="4" strokeLinecap="round" />
          <text x="278" y="176" fontSize="34">✏️</text>
        </svg>
      );

    /* ==================== 英语 ==================== */
    case 'en-greeting':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="英语打招呼气泡">
          <rect width="360" height="220" rx="22" fill="#fff3e2" />
          <rect x="34" y="42" width="176" height="68" rx="24" fill="#ffffff" stroke="#f5931e" strokeWidth="4" />
          <text x="122" y="84" textAnchor="middle" fontSize="24" fontWeight="900" fill="#c66e08">Hello! 👋</text>
          <rect x="148" y="122" width="178" height="64" rx="24" fill="#f5931e" />
          <text x="237" y="162" textAnchor="middle" fontSize="22" fontWeight="900" fill="#ffffff">Hi! Nice to meet you!</text>
        </svg>
      );

    case 'en-phonics':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="自然拼读字母音">
          <rect width="360" height="220" rx="22" fill="#fff4e0" />
          <text x="180" y="38" textAnchor="middle" fontSize="19" fontWeight="900" fill="#c66e08">Phonics 拼一拼</text>
          {[
            { letter: 'C', color: '#e24a3b', x: 56 },
            { letter: 'A', color: '#2589f5', x: 152 },
            { letter: 'T', color: '#20a464', x: 248 },
          ].map((item) => (
            <g key={item.letter}>
              <rect x={item.x} y="66" width="66" height="74" rx="18" fill={item.color} />
              <text x={item.x + 33} y="116" textAnchor="middle" fontSize="38" fontWeight="900" fill="#fff">
                {item.letter}
              </text>
            </g>
          ))}
          <text x="136" y="112" textAnchor="middle" fontSize="26" fontWeight="900" fill="#c66e08">+</text>
          <text x="232" y="112" textAnchor="middle" fontSize="26" fontWeight="900" fill="#c66e08">+</text>
          <text x="180" y="180" textAnchor="middle" fontSize="22" fontWeight="900" fill="#2b2620">→  cat 🐱</text>
        </svg>
      );

    case 'en-family-school':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="家庭与学校">
          <rect width="360" height="220" rx="22" fill="#fff5e6" />
          <rect x="44" y="64" width="122" height="106" rx="20" fill="#ffffff" stroke="#f5931e" strokeWidth="3.5" />
          <text x="105" y="116" textAnchor="middle" fontSize="38">🏠</text>
          <text x="105" y="152" textAnchor="middle" fontSize="17" fontWeight="900" fill="#c66e08">Family</text>
          <rect x="194" y="64" width="122" height="106" rx="20" fill="#ffffff" stroke="#2589f5" strokeWidth="3.5" />
          <text x="255" y="116" textAnchor="middle" fontSize="38">🏫</text>
          <text x="255" y="152" textAnchor="middle" fontSize="17" fontWeight="900" fill="#1563bc">School</text>
        </svg>
      );

    case 'en-food-weather':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="美食与天气">
          <rect width="360" height="220" rx="22" fill="#fff3e2" />
          <circle cx="108" cy="108" r="56" fill="#ffffff" stroke="#f5931e" strokeWidth="4" />
          <text x="108" y="122" textAnchor="middle" fontSize="42">🍎</text>
          <text x="108" y="188" textAnchor="middle" fontSize="16" fontWeight="900" fill="#c66e08">Yummy Food</text>
          <circle cx="252" cy="108" r="56" fill="#ffffff" stroke="#2589f5" strokeWidth="4" />
          <text x="252" y="122" textAnchor="middle" fontSize="42">☀️</text>
          <text x="252" y="188" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1563bc">Sunny Day</text>
        </svg>
      );

    case 'en-animals':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="可爱动物朋友">
          <rect width="360" height="220" rx="22" fill="#fff4e2" />
          <text x="180" y="38" textAnchor="middle" fontSize="19" fontWeight="900" fill="#c66e08">Animal Friends</text>
          {[
            { icon: '🐶', label: 'dog', x: 76 },
            { icon: '🐱', label: 'cat', x: 180 },
            { icon: '🐰', label: 'rabbit', x: 284 },
          ].map((a) => (
            <g key={a.label}>
              <circle cx={a.x} cy="112" r="40" fill="#ffffff" stroke="#f5931e" strokeWidth="3.5" />
              <text x={a.x} y="124" textAnchor="middle" fontSize="34">{a.icon}</text>
              <text x={a.x} y="178" textAnchor="middle" fontSize="17" fontWeight="900" fill="#c66e08">{a.label}</text>
            </g>
          ))}
        </svg>
      );

    /* ==================== 通用兜底 ==================== */
    case 'sci-generic':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="科学探索">
          <rect width="360" height="220" rx="22" fill="#e5f7ee" />
          <circle cx="180" cy="100" r="58" fill="#ffffff" stroke="#20a464" strokeWidth="4" />
          <text x="180" y="116" textAnchor="middle" fontSize="50">🔬</text>
          <text x="180" y="186" textAnchor="middle" fontSize="19" fontWeight="900" fill="#147a48">动手观察 · 发现奥秘</text>
        </svg>
      );

    case 'cn-generic':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="语文阅读">
          <rect width="360" height="220" rx="22" fill="#fdebe8" />
          <circle cx="180" cy="100" r="58" fill="#ffffff" stroke="#e24a3b" strokeWidth="4" />
          <text x="180" y="116" textAnchor="middle" fontSize="50">📖</text>
          <text x="180" y="186" textAnchor="middle" fontSize="19" fontWeight="900" fill="#b53225">细细读 · 好好写</text>
        </svg>
      );

    case 'en-generic':
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="英语开口说">
          <rect width="360" height="220" rx="22" fill="#fff3e2" />
          <circle cx="180" cy="100" r="58" fill="#ffffff" stroke="#f5931e" strokeWidth="4" />
          <text x="180" y="116" textAnchor="middle" fontSize="50">💬</text>
          <text x="180" y="186" textAnchor="middle" fontSize="19" fontWeight="900" fill="#c66e08">Listen & Speak!</text>
        </svg>
      );

    case 'math-generic':
    default:
      return (
        <svg viewBox="0 0 360 220" className="concept-svg" role="img" aria-label="数学思维">
          <rect width="360" height="220" rx="22" fill="#e8f3ff" />
          <circle cx="180" cy="100" r="58" fill="#ffffff" stroke="#2589f5" strokeWidth="4" />
          <text x="180" y="116" textAnchor="middle" fontSize="50">🧮</text>
          <text x="180" y="186" textAnchor="middle" fontSize="19" fontWeight="900" fill="#1563bc">想一想 · 画一画</text>
        </svg>
      );
  }
}

export const ConceptVisual: React.FC<ConceptVisualProps> = ({
  visualKey,
  subject,
  className = '',
}) => {
  const key = visualKey || (subject ? DEFAULT_BY_SUBJECT[subject] : 'math-generic');
  return <div className={`concept-visual-card ${className}`}>{renderIllustration(key)}</div>;
};

export default ConceptVisual;
