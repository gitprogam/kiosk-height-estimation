/**
 * 신장 & 연령 통합 사용자 특성 감지 모듈
 * 
 * 연령 감지(Age Detection)와 신장 추정(Height Estimation)을 결합하여
 * 사용자의 신체적 특성을 종합적으로 파악하고 UI를 최적화합니다.
 */

class UserCharacteristicsDetector {
  constructor() {
    this.userProfile = {
      age: null,
      ageCategory: null,
      height: null,
      heightCategory: null,
      combinedCategory: null,
      confidence: 0,
      lastUpdate: null
    };
    
    this.detectionActive = false;
    this.poseDetector = null;
    this.videoElement = null;
    
    console.log('[UserCharacteristicsDetector] 초기화 완료');
  }

  /**
   * 신장과 연령을 결합하여 최종 사용자 카테고리 결정
   * 
   * @param {number} age - 추정된 연령
   * @param {number} height - 추정된 신장 (미터)
   * @returns {string} 최종 카테고리
   */
  determineCombinedCategory(age, height) {
    // 연령 기반 우선 분류
    let ageCategory;
    if (age < 13) ageCategory = 'child';
    else if (age < 20) ageCategory = 'teen';
    else if (age < 65) ageCategory = 'adult';
    else ageCategory = 'senior';
    
    // 신장 기반 분류
    let heightCategory;
    if (height < 1.3) heightCategory = 'child';
    else if (height < 1.6) heightCategory = 'teen';
    else if (height < 1.85) heightCategory = 'adult';
    else heightCategory = 'senior';
    
    // 연령과 신장이 일치하지 않는 경우 처리
    // 예: 고령자이지만 신장이 작은 경우 → 신장 기반으로 UI 조정
    if (ageCategory === 'senior' && heightCategory === 'child') {
      return 'senior-short'; // 작은 노인
    }
    if (ageCategory === 'child' && heightCategory === 'adult') {
      return 'child-tall'; // 큰 어린이
    }
    
    // 일반적인 경우: 신장을 우선으로 고려 (물리적 접근성이 더 중요)
    return heightCategory || ageCategory;
  }

  /**
   * 사용자 특성 업데이트
   * 
   * @param {Object} ageData - 연령 감지 결과 { age, confidence }
   * @param {Object} heightData - 신장 추정 결과 { height, confidence }
   */
  updateUserProfile(ageData, heightData) {
    const now = new Date();
    
    // 연령 정보 업데이트
    if (ageData && ageData.age !== null) {
      this.userProfile.age = ageData.age;
      this.userProfile.ageConfidence = ageData.confidence || 0;
    }
    
    // 신장 정보 업데이트
    if (heightData && heightData.height !== null) {
      this.userProfile.height = heightData.height;
      this.userProfile.heightConfidence = heightData.confidence || 0;
    }
    
    // 최종 카테고리 결정
    if (this.userProfile.age !== null && this.userProfile.height !== null) {
      this.userProfile.combinedCategory = this.determineCombinedCategory(
        this.userProfile.age,
        this.userProfile.height
      );
      
      // 전체 신뢰도 (연령과 신장 신뢰도의 평균)
      this.userProfile.confidence = (
        (this.userProfile.ageConfidence || 0) + 
        (this.userProfile.heightConfidence || 0)
      ) / 2;
    }
    
    this.userProfile.lastUpdate = now;
    
    console.log('[UserCharacteristicsDetector] 프로필 업데이트:', this.userProfile);
  }

  /**
   * UI 조정 파라미터 생성
   * 연령과 신장 모두를 고려한 최적화된 UI 설정
   * 
   * @returns {Object} UI 조정 파라미터
   */
  getOptimizedUIParams() {
    const category = this.userProfile.combinedCategory || 'adult';
    
    const uiParams = {
      'child': {
        fontSize: 24,
        buttonHeight: 70,
        buttonPadding: 20,
        gap: 24,
        borderRadius: 16,
        screenOffset: 0.4,
        description: '어린이 모드 (큰 버튼, 큰 글씨)',
        color: '#FF6B6B'  // 빨강
      },
      'teen': {
        fontSize: 18,
        buttonHeight: 56,
        buttonPadding: 16,
        gap: 18,
        borderRadius: 14,
        screenOffset: 0.3,
        description: '청소년 모드 (중간 크기)',
        color: '#4ECDC4'  // 청록
      },
      'adult': {
        fontSize: 16,
        buttonHeight: 48,
        buttonPadding: 14,
        gap: 14,
        borderRadius: 12,
        screenOffset: 0.2,
        description: '성인 모드 (표준 크기)',
        color: '#0984E3'  // 파랑
      },
      'senior': {
        fontSize: 32,
        buttonHeight: 90,
        buttonPadding: 28,
        gap: 32,
        borderRadius: 18,
        screenOffset: 0.1,
        description: '노인 모드 (초대형 버튼, 굵은 글씨)',
        color: '#F39C12'  // 주황
      },
      'senior-short': {
        fontSize: 28,
        buttonHeight: 80,
        buttonPadding: 24,
        gap: 28,
        borderRadius: 16,
        screenOffset: 0.35,
        description: '작은 노인 모드 (낮은 위치, 큰 크기)',
        color: '#E74C3C'  // 주황-빨강
      },
      'child-tall': {
        fontSize: 20,
        buttonHeight: 60,
        buttonPadding: 18,
        gap: 20,
        borderRadius: 14,
        screenOffset: 0.25,
        description: '큰 어린이 모드 (중상 크기)',
        color: '#9B59B6'  // 보라
      }
    };
    
    return uiParams[category] || uiParams.adult;
  }

  /**
   * DOM에 UI 파라미터 적용
   * 
   * @param {HTMLElement} element - 적용할 요소 (기본값: body)
   */
  applyUIParams(element = document.body) {
    const params = this.getOptimizedUIParams();
    
    // CSS 변수 설정
    element.style.setProperty('--font-size', params.fontSize + 'px');
    element.style.setProperty('--btn-height', params.buttonHeight + 'px');
    element.style.setProperty('--btn-padding', params.buttonPadding + 'px');
    element.style.setProperty('--gap', params.gap + 'px');
    element.style.setProperty('--border-radius', params.borderRadius + 'px');
    
    // 클래스 업데이트
    element.className = element.className
      .replace(/height-\w+/g, '')
      .replace(/age-\w+/g, '')
      .trim();
    
    element.classList.add('height-' + this.userProfile.combinedCategory);
    
    console.log('[UserCharacteristicsDetector] UI 파라미터 적용:', params);
  }

  /**
   * 사용자 프로필 정보 표시 (디버깅용)
   */
  displayProfileInfo() {
    const info = {
      '연령': this.userProfile.age ? `${Math.round(this.userProfile.age)}세` : 'N/A',
      '연령 신뢰도': this.userProfile.ageConfidence ? `${(this.userProfile.ageConfidence * 100).toFixed(1)}%` : 'N/A',
      '신장': this.userProfile.height ? `${(this.userProfile.height * 100).toFixed(1)}cm` : 'N/A',
      '신장 신뢰도': this.userProfile.heightConfidence ? `${(this.userProfile.heightConfidence * 100).toFixed(1)}%` : 'N/A',
      '최종 카테고리': this.userProfile.combinedCategory || 'N/A',
      '전체 신뢰도': `${(this.userProfile.confidence * 100).toFixed(1)}%`,
      '마지막 업데이트': this.userProfile.lastUpdate ? this.userProfile.lastUpdate.toLocaleTimeString('ko-KR') : 'N/A'
    };
    
    console.table(info);
    return info;
  }

  /**
   * 사용자 프로필 리셋
   */
  reset() {
    this.userProfile = {
      age: null,
      ageCategory: null,
      height: null,
      heightCategory: null,
      combinedCategory: null,
      confidence: 0,
      lastUpdate: null
    };
    console.log('[UserCharacteristicsDetector] 프로필 리셋 완료');
  }

  /**
   * 현재 프로필 정보 반환
   */
  getProfile() {
    return { ...this.userProfile };
  }
}

// 전역 인스턴스 생성
const userCharacteristicsDetector = new UserCharacteristicsDetector();

console.log('[UserCharacteristicsDetector] 모듈 로드 완료');
