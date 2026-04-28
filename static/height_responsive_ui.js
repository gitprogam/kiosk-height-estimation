/**
 * 신장 기반 반응형 UI 조정 모듈
 * 
 * 사용자의 신장을 바탕으로 UI 요소의 위치, 크기, 배치를 동적으로 조정합니다.
 * 특히 버튼의 물리적 위치를 사용자의 팔 높이에 맞게 배치합니다.
 */

class HeightResponsiveUI {
  constructor() {
    this.currentHeight = null;
    this.currentCategory = null;
    this.screenHeight = window.innerHeight;
    this.screenWidth = window.innerWidth;
    
    // 신장별 버튼 배치 위치 (화면 높이의 비율)
    this.buttonPositions = {
      child: {
        primary: 0.75,      // 화면 하단 75% 위치 (어린이 팔 높이)
        secondary: 0.65,    // 화면 하단 65% 위치
      },
      teen: {
        primary: 0.70,      // 화면 하단 70% 위치
        secondary: 0.60,
      },
      adult: {
        primary: 0.60,      // 화면 중앙 60% 위치
        secondary: 0.50,
      },
      senior: {
        primary: 0.50,      // 화면 중앙 50% 위치 (고신장자 팔 높이)
        secondary: 0.40,
      },
      'senior-short': {
        primary: 0.65,      // 화면 하단 65% 위치 (작은 노인)
        secondary: 0.55,
      },
      'child-tall': {
        primary: 0.65,      // 화면 하단 65% 위치 (큰 어린이)
        secondary: 0.55,
      }
    };
    
    console.log('[HeightResponsiveUI] 초기화 완료');
  }

  /**
   * 신장 카테고리에 따른 버튼 배치 위치 계산
   * 
   * @param {string} category - 신장 카테고리
   * @param {string} buttonType - 버튼 타입 ('primary' | 'secondary')
   * @returns {number} 화면 상단으로부터의 픽셀 거리
   */
  calculateButtonPosition(category, buttonType = 'primary') {
    const positions = this.buttonPositions[category] || this.buttonPositions.adult;
    const ratio = positions[buttonType] || positions.primary;
    
    // 화면 높이에 따른 픽셀 위치 계산
    // 예: 화면 높이 1000px, ratio 0.6 → 600px (화면 상단으로부터)
    return this.screenHeight * ratio;
  }

  /**
   * 신장 카테고리에 따른 컨테이너 배치 조정
   * 
   * @param {HTMLElement} container - 조정할 컨테이너
   * @param {string} category - 신장 카테고리
   */
  adjustContainerLayout(container, category) {
    if (!container) return;
    
    const params = this.getLayoutParams(category);
    
    // Flexbox 방향 조정
    container.style.flexDirection = params.flexDirection;
    
    // 정렬 조정
    container.style.justifyContent = params.justifyContent;
    container.style.alignItems = params.alignItems;
    
    // 패딩 조정
    container.style.padding = `${params.padding}px`;
    
    // 갭 조정
    container.style.gap = `${params.gap}px`;
  }

  /**
   * 신장 카테고리별 레이아웃 파라미터
   * 
   * @param {string} category - 신장 카테고리
   * @returns {Object} 레이아웃 파라미터
   */
  getLayoutParams(category) {
    const params = {
      child: {
        flexDirection: 'column',
        justifyContent: 'flex-end',     // 하단 정렬
        alignItems: 'center',
        padding: 20,
        gap: 24,
        containerHeight: '100vh',
        buttonGroupPosition: 'fixed-bottom'
      },
      teen: {
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: 18,
        gap: 18,
        containerHeight: '100vh',
        buttonGroupPosition: 'fixed-bottom'
      },
      adult: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 14,
        gap: 14,
        containerHeight: 'auto',
        buttonGroupPosition: 'static'
      },
      senior: {
        flexDirection: 'column',
        justifyContent: 'flex-start',   // 상단 정렬
        alignItems: 'center',
        padding: 28,
        gap: 32,
        containerHeight: '100vh',
        buttonGroupPosition: 'fixed-top'
      },
      'senior-short': {
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: 24,
        gap: 28,
        containerHeight: '100vh',
        buttonGroupPosition: 'fixed-bottom'
      },
      'child-tall': {
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: 18,
        gap: 20,
        containerHeight: '100vh',
        buttonGroupPosition: 'fixed-bottom'
      }
    };
    
    return params[category] || params.adult;
  }

  /**
   * 버튼 그룹의 물리적 위치 조정
   * 
   * @param {HTMLElement} buttonGroup - 버튼 그룹 요소
   * @param {string} category - 신장 카테고리
   */
  adjustButtonGroupPosition(buttonGroup, category) {
    if (!buttonGroup) return;
    
    const params = this.getLayoutParams(category);
    const position = this.calculateButtonPosition(category, 'primary');
    
    // 기존 위치 스타일 제거
    buttonGroup.style.position = '';
    buttonGroup.style.bottom = '';
    buttonGroup.style.top = '';
    buttonGroup.style.left = '';
    buttonGroup.style.right = '';
    
    // 카테고리별 위치 설정
    if (params.buttonGroupPosition === 'fixed-bottom') {
      buttonGroup.style.position = 'fixed';
      buttonGroup.style.bottom = '20px';
      buttonGroup.style.left = '50%';
      buttonGroup.style.transform = 'translateX(-50%)';
      buttonGroup.style.zIndex = '100';
    } else if (params.buttonGroupPosition === 'fixed-top') {
      buttonGroup.style.position = 'fixed';
      buttonGroup.style.top = '20px';
      buttonGroup.style.left = '50%';
      buttonGroup.style.transform = 'translateX(-50%)';
      buttonGroup.style.zIndex = '100';
    }
    
    console.log(`[HeightResponsiveUI] 버튼 그룹 위치 조정: ${params.buttonGroupPosition}`);
  }

  /**
   * 신장 카테고리에 따른 전체 레이아웃 적용
   * 
   * @param {string} category - 신장 카테고리
   * @param {number} height - 사용자 신장 (미터)
   */
  applyResponsiveLayout(category, height) {
    this.currentHeight = height;
    this.currentCategory = category;
    
    const params = this.getLayoutParams(category);
    
    // 메인 컨테이너 조정
    const main = document.querySelector('main');
    if (main) {
      this.adjustContainerLayout(main, category);
    }
    
    // 메뉴 섹션 조정
    const menuSection = document.querySelector('.menu-section');
    if (menuSection) {
      menuSection.style.maxHeight = params.containerHeight === '100vh' 
        ? 'calc(100vh - 300px)' 
        : 'auto';
      menuSection.style.overflowY = 'auto';
    }
    
    // 장바구니 섹션 조정
    const cartSection = document.querySelector('.cart-section');
    if (cartSection) {
      if (params.buttonGroupPosition === 'fixed-bottom') {
        cartSection.style.position = 'fixed';
        cartSection.style.bottom = '0';
        cartSection.style.left = '0';
        cartSection.style.right = '0';
        cartSection.style.width = '100%';
        cartSection.style.maxHeight = '280px';
        cartSection.style.overflowY = 'auto';
        cartSection.style.zIndex = '99';
      } else if (params.buttonGroupPosition === 'fixed-top') {
        cartSection.style.position = 'fixed';
        cartSection.style.top = '0';
        cartSection.style.left = '0';
        cartSection.style.right = '0';
        cartSection.style.width = '100%';
        cartSection.style.maxHeight = '200px';
        cartSection.style.overflowY = 'auto';
        cartSection.style.zIndex = '99';
      } else {
        cartSection.style.position = 'static';
        cartSection.style.maxHeight = 'none';
      }
    }
    
    // 모든 버튼 조정
    this.adjustAllButtons(category);
    
    // 모달 조정
    this.adjustModals(category);
    
    console.log(`[HeightResponsiveUI] 반응형 레이아웃 적용: ${category}`);
  }

  /**
   * 모든 버튼의 크기와 터치 영역 조정
   * 
   * @param {string} category - 신장 카테고리
   */
  adjustAllButtons(category) {
    const buttons = document.querySelectorAll('button, .btn');
    
    buttons.forEach(btn => {
      // 클래스 기반 버튼 타입 판별
      if (btn.classList.contains('btn-primary') || btn.classList.contains('primary')) {
        btn.style.minHeight = this.getButtonHeight(category, 'primary') + 'px';
        btn.style.minWidth = '120px';
      } else {
        btn.style.minHeight = this.getButtonHeight(category, 'secondary') + 'px';
        btn.style.minWidth = '100px';
      }
      
      // 터치 영역 최소 크기 보장 (44x44px)
      btn.style.minHeight = Math.max(
        parseInt(btn.style.minHeight),
        44
      ) + 'px';
    });
  }

  /**
   * 신장 카테고리별 버튼 높이
   * 
   * @param {string} category - 신장 카테고리
   * @param {string} type - 버튼 타입 ('primary' | 'secondary')
   * @returns {number} 버튼 높이 (픽셀)
   */
  getButtonHeight(category, type = 'primary') {
    const heights = {
      child: { primary: 70, secondary: 60 },
      teen: { primary: 56, secondary: 48 },
      adult: { primary: 48, secondary: 40 },
      senior: { primary: 90, secondary: 80 },
      'senior-short': { primary: 80, secondary: 70 },
      'child-tall': { primary: 60, secondary: 50 }
    };
    
    return (heights[category] || heights.adult)[type];
  }

  /**
   * 모달 창 조정
   * 
   * @param {string} category - 신장 카테고리
   */
  adjustModals(category) {
    const modals = document.querySelectorAll('dialog, .modal');
    
    modals.forEach(modal => {
      const content = modal.querySelector('.modal-content');
      if (content) {
        content.style.maxHeight = '80vh';
        content.style.overflowY = 'auto';
      }
    });
  }

  /**
   * 화면 크기 변경 시 레이아웃 재조정
   */
  handleWindowResize() {
    this.screenHeight = window.innerHeight;
    this.screenWidth = window.innerWidth;
    
    if (this.currentCategory) {
      this.applyResponsiveLayout(this.currentCategory, this.currentHeight);
    }
  }

  /**
   * 신장 기반 폰트 크기 조정
   * 
   * @param {string} category - 신장 카테고리
   */
  adjustFontSizes(category) {
    const fontSizes = {
      child: {
        h1: 32,
        h2: 28,
        h3: 24,
        body: 24,
        small: 18
      },
      teen: {
        h1: 28,
        h2: 24,
        h3: 20,
        body: 18,
        small: 14
      },
      adult: {
        h1: 24,
        h2: 20,
        h3: 18,
        body: 16,
        small: 12
      },
      senior: {
        h1: 40,
        h2: 36,
        h3: 32,
        body: 32,
        small: 24
      },
      'senior-short': {
        h1: 36,
        h2: 32,
        h3: 28,
        body: 28,
        small: 20
      },
      'child-tall': {
        h1: 28,
        h2: 24,
        h3: 22,
        body: 20,
        small: 16
      }
    };
    
    const sizes = fontSizes[category] || fontSizes.adult;
    
    // CSS 변수로 설정
    document.documentElement.style.setProperty('--font-h1', sizes.h1 + 'px');
    document.documentElement.style.setProperty('--font-h2', sizes.h2 + 'px');
    document.documentElement.style.setProperty('--font-h3', sizes.h3 + 'px');
    document.documentElement.style.setProperty('--font-body', sizes.body + 'px');
    document.documentElement.style.setProperty('--font-small', sizes.small + 'px');
  }

  /**
   * 신장 기반 색상 테마 적용
   * 
   * @param {string} category - 신장 카테고리
   */
  applyColorTheme(category) {
    const themes = {
      child: {
        primary: '#FF6B6B',      // 빨강
        secondary: '#FFD93D',    // 노랑
        accent: '#6BCB77'        // 초록
      },
      teen: {
        primary: '#4ECDC4',      // 청록
        secondary: '#95E1D3',    // 민트
        accent: '#F38181'        // 핑크
      },
      adult: {
        primary: '#0984E3',      // 파랑
        secondary: '#6C5CE7',    // 보라
        accent: '#00B894'        // 초록
      },
      senior: {
        primary: '#F39C12',      // 주황
        secondary: '#E74C3C',    // 빨강
        accent: '#3498DB'        // 밝은 파랑
      },
      'senior-short': {
        primary: '#E74C3C',      // 빨강
        secondary: '#F39C12',    // 주황
        accent: '#3498DB'        // 파랑
      },
      'child-tall': {
        primary: '#9B59B6',      // 보라
        secondary: '#8E44AD',    // 진한 보라
        accent: '#2ECC71'        // 초록
      }
    };
    
    const theme = themes[category] || themes.adult;
    
    // CSS 변수로 설정
    document.documentElement.style.setProperty('--color-primary', theme.primary);
    document.documentElement.style.setProperty('--color-secondary', theme.secondary);
    document.documentElement.style.setProperty('--color-accent', theme.accent);
  }

  /**
   * 신장 기반 전체 UI 테마 적용
   * 
   * @param {string} category - 신장 카테고리
   * @param {number} height - 사용자 신장 (미터)
   */
  applyCompleteTheme(category, height) {
    this.adjustFontSizes(category);
    this.applyColorTheme(category);
    this.applyResponsiveLayout(category, height);
  }

  /**
   * 현재 상태 정보 반환
   */
  getStatus() {
    return {
      currentHeight: this.currentHeight ? this.currentHeight.toFixed(2) + 'm' : 'N/A',
      currentCategory: this.currentCategory || 'N/A',
      screenHeight: this.screenHeight + 'px',
      screenWidth: this.screenWidth + 'px'
    };
  }
}

// 전역 인스턴스 생성
const heightResponsiveUI = new HeightResponsiveUI();

// 윈도우 리사이즈 이벤트 리스너
window.addEventListener('resize', () => {
  heightResponsiveUI.handleWindowResize();
});

console.log('[HeightResponsiveUI] 모듈 로드 완료');
