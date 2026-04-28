/**
 * 신장 추정 알고리즘 (Height Estimation Algorithm)
 * 
 * 원리:
 * - 단일 카메라의 기하학적 모델을 활용하여 사용자 신장 추정
 * - 카메라 설치 높이(Hc)와 각도(θc)를 기반으로 계산
 * - MediaPipe Pose를 사용하여 신체 랜드마크 검출
 * 
 * 공식: H = Hc - D * tan(θc - β)
 * 여기서:
 *   H: 사용자 신장
 *   Hc: 카메라 설치 높이
 *   D: 카메라와 사용자 사이의 거리
 *   θc: 카메라 틸트 각도
 *   β: 이미지 중심으로부터 머리 위치까지의 화각 차이
 */

class HeightEstimator {
  constructor(options = {}) {
    // 카메라 설정 (라즈베리파이 키오스크 기준)
    this.cameraHeight = options.cameraHeight || 1.6; // 미터 (약 160cm)
    this.cameraTiltAngle = options.cameraTiltAngle || 0; // 도 (0도 = 수평)
    this.focalLength = options.focalLength || 500; // 픽셀 (카메라 캘리브레이션 필요)
    this.imageWidth = options.imageWidth || 640;
    this.imageHeight = options.imageHeight || 480;
    
    // 신장 추정 결과 저장
    this.estimatedHeight = null;
    this.confidence = 0;
    this.lastHeightReadings = [];
    this.maxReadings = 10; // 이동 평균 계산용
    
    // 카메라 설정 플래그
    this.isCalibrated = false;
    this.calibrationDistance = null; // 캘리브레이션용 알려진 거리
    
    console.log('[HeightEstimator] 초기화 완료');
    console.log(`  - 카메라 높이: ${this.cameraHeight}m`);
    console.log(`  - 카메라 각도: ${this.cameraTiltAngle}°`);
  }

  /**
   * 카메라 캘리브레이션
   * 알려진 거리에서의 픽셀 좌표를 통해 초점거리 계산
   * 
   * @param {number} knownDistance - 알려진 거리 (미터)
   * @param {number} pixelHeight - 해당 거리에서의 픽셀 높이
   */
  calibrate(knownDistance, pixelHeight) {
    if (pixelHeight === 0) {
      console.warn('[HeightEstimator] 캘리브레이션 실패: pixelHeight가 0입니다');
      return false;
    }
    
    // 초점거리 계산: f = (pixelHeight * distance) / objectHeight
    // 표준 성인 신장 1.7m 기준
    const standardHeight = 1.7;
    this.focalLength = (pixelHeight * knownDistance) / standardHeight;
    this.calibrationDistance = knownDistance;
    this.isCalibrated = true;
    
    console.log(`[HeightEstimator] 캘리브레이션 완료`);
    console.log(`  - 알려진 거리: ${knownDistance}m`);
    console.log(`  - 픽셀 높이: ${pixelHeight}px`);
    console.log(`  - 계산된 초점거리: ${this.focalLength.toFixed(2)}`);
    
    return true;
  }

  /**
   * 거리 추정 (Distance Estimation)
   * 카메라의 설치 높이와 각도, 그리고 이미지 상의 발 위치를 이용하여
   * 카메라와 사용자 사이의 수평 거리 계산
   * 
   * @param {number} footPixelY - 이미지 상의 발 위치 (픽셀 Y좌표)
   * @returns {number} 추정된 거리 (미터)
   */
  estimateDistance(footPixelY) {
    // 이미지 중심으로부터의 픽셀 거리
    const pixelDistanceFromCenter = this.imageHeight / 2 - footPixelY;
    
    // 화각(Field of View) 계산
    // tan(α) = pixelDistance / focalLength
    const angleRad = Math.atan(pixelDistanceFromCenter / this.focalLength);
    const angleDeg = angleRad * (180 / Math.PI);
    
    // 카메라 각도를 고려한 실제 각도
    const actualAngle = this.cameraTiltAngle + angleDeg;
    const actualAngleRad = actualAngle * (Math.PI / 180);
    
    // 거리 계산: D = Hc / tan(θ)
    // 여기서 θ는 카메라에서 발까지의 각도
    if (Math.abs(Math.tan(actualAngleRad)) < 0.001) {
      return Infinity;
    }
    
    const distance = this.cameraHeight / Math.tan(actualAngleRad);
    
    return Math.max(distance, 0.1); // 최소 거리 0.1m
  }

  /**
   * 신장 추정 (Height Estimation)
   * MediaPipe Pose 랜드마크를 사용하여 신장 추정
   * 
   * @param {Object} pose - MediaPipe Pose 결과
   *   - pose.keypoints: 신체 랜드마크 배열
   *     [0]: nose, [9]: left_wrist, [10]: right_wrist,
   *     [11]: left_shoulder, [12]: right_shoulder,
   *     [13]: left_elbow, [14]: right_elbow,
   *     [15]: left_hip, [16]: right_hip,
   *     [19]: left_ankle, [20]: right_ankle
   * @returns {Object} { height, confidence, details }
   */
  estimateHeightFromPose(pose) {
    if (!pose || !pose.keypoints || pose.keypoints.length === 0) {
      console.warn('[HeightEstimator] 유효한 포즈 데이터가 없습니다');
      return { height: null, confidence: 0, details: {} };
    }

    const keypoints = pose.keypoints;
    
    // 필요한 랜드마크 추출
    const nose = keypoints[0];
    const leftShoulder = keypoints[11];
    const rightShoulder = keypoints[12];
    const leftHip = keypoints[15];
    const rightHip = keypoints[16];
    const leftAnkle = keypoints[19];
    const rightAnkle = keypoints[20];
    
    // 신뢰도 확인 (0.5 이상이어야 유효)
    const minConfidence = 0.5;
    const validKeypoints = [nose, leftShoulder, rightShoulder, leftHip, rightHip, leftAnkle, rightAnkle]
      .filter(kp => kp && kp.score > minConfidence);
    
    if (validKeypoints.length < 5) {
      console.warn('[HeightEstimator] 충분한 랜드마크를 감지하지 못했습니다');
      return { height: null, confidence: 0, details: { validKeypoints: validKeypoints.length } };
    }

    // 발 위치 결정 (왼쪽 또는 오른쪽 발 중 더 신뢰도 높은 것)
    const footY = leftAnkle && rightAnkle 
      ? (leftAnkle.score > rightAnkle.score ? leftAnkle.y : rightAnkle.y) * this.imageHeight
      : (leftAnkle?.y || rightAnkle?.y) * this.imageHeight;
    
    // 거리 추정
    const distance = this.estimateDistance(footY);
    
    // 머리 위치 (코의 Y좌표)
    const headPixelY = nose.y * this.imageHeight;
    
    // 화각 차이 계산 (머리 위치)
    const headPixelDistanceFromCenter = this.imageHeight / 2 - headPixelY;
    const headAngleRad = Math.atan(headPixelDistanceFromCenter / this.focalLength);
    const headAngleDeg = headAngleRad * (180 / Math.PI);
    
    // 신장 계산: H = Hc - D * tan(θc - β)
    const actualHeadAngle = this.cameraTiltAngle - headAngleDeg;
    const actualHeadAngleRad = actualHeadAngle * (Math.PI / 180);
    const estimatedHeight = this.cameraHeight - distance * Math.tan(actualHeadAngleRad);
    
    // 신뢰도 계산
    const avgConfidence = validKeypoints.reduce((sum, kp) => sum + kp.score, 0) / validKeypoints.length;
    
    // 신장 범위 확인 (30cm ~ 220cm)
    const isValidHeight = estimatedHeight > 0.3 && estimatedHeight < 2.2;
    const confidence = isValidHeight ? avgConfidence : 0;
    
    // 이동 평균 계산 (노이즈 감소)
    if (confidence > 0.5) {
      this.lastHeightReadings.push(estimatedHeight);
      if (this.lastHeightReadings.length > this.maxReadings) {
        this.lastHeightReadings.shift();
      }
    }
    
    const smoothedHeight = this.lastHeightReadings.length > 0
      ? this.lastHeightReadings.reduce((a, b) => a + b) / this.lastHeightReadings.length
      : estimatedHeight;
    
    this.estimatedHeight = smoothedHeight;
    this.confidence = confidence;
    
    return {
      height: smoothedHeight,
      confidence: confidence,
      details: {
        rawHeight: estimatedHeight,
        distance: distance,
        headAngle: headAngleDeg,
        validKeypoints: validKeypoints.length,
        readingCount: this.lastHeightReadings.length
      }
    };
  }

  /**
   * 신장 범주 분류
   * 추정된 신장을 바탕으로 사용자 그룹 분류
   * 
   * @param {number} height - 신장 (미터)
   * @returns {string} 사용자 그룹 ('child', 'teen', 'adult', 'senior')
   */
  classifyHeightCategory(height) {
    if (height === null) return 'unknown';
    
    if (height < 1.3) return 'child';      // 130cm 미만: 어린이
    if (height < 1.6) return 'teen';       // 130~160cm: 청소년
    if (height < 1.85) return 'adult';     // 160~185cm: 성인
    return 'senior';                        // 185cm 이상: 고신장 또는 노인
  }

  /**
   * 신장 기반 UI 조정 파라미터 반환
   * 
   * @param {number} height - 신장 (미터)
   * @returns {Object} UI 조정 파라미터
   */
  getUIAdjustmentParams(height) {
    const category = this.classifyHeightCategory(height);
    
    const params = {
      child: {
        category: 'child',
        label: '어린이 (130cm 미만)',
        buttonHeight: 70,
        fontSize: 24,
        screenOffset: 0.4,        // 화면 하단 40%에 버튼 배치
        description: '큰 버튼, 큰 글씨'
      },
      teen: {
        category: 'teen',
        label: '청소년 (130~160cm)',
        buttonHeight: 56,
        fontSize: 18,
        screenOffset: 0.3,        // 화면 하단 30%에 버튼 배치
        description: '중간 버튼, 중간 글씨'
      },
      adult: {
        category: 'adult',
        label: '성인 (160~185cm)',
        buttonHeight: 48,
        fontSize: 16,
        screenOffset: 0.2,        // 화면 중앙에 버튼 배치
        description: '표준 크기'
      },
      senior: {
        category: 'senior',
        label: '고신장 (185cm 이상)',
        buttonHeight: 56,
        fontSize: 18,
        screenOffset: -0.1,       // 화면 상단으로 버튼 배치
        description: '높게 배치된 버튼'
      }
    };
    
    return params[category] || params.adult;
  }

  /**
   * 신장 추정 결과 리셋
   */
  reset() {
    this.estimatedHeight = null;
    this.confidence = 0;
    this.lastHeightReadings = [];
  }

  /**
   * 현재 상태 정보 반환
   */
  getStatus() {
    return {
      estimatedHeight: this.estimatedHeight ? this.estimatedHeight.toFixed(2) + 'm' : 'N/A',
      confidence: (this.confidence * 100).toFixed(1) + '%',
      isCalibrated: this.isCalibrated,
      readingCount: this.lastHeightReadings.length,
      cameraHeight: this.cameraHeight + 'm',
      cameraTiltAngle: this.cameraTiltAngle + '°'
    };
  }
}

// 전역 인스턴스 생성
const heightEstimator = new HeightEstimator({
  cameraHeight: 1.6,        // 160cm (라즈베리파이 설치 높이)
  cameraTiltAngle: 0,       // 수평 (필요시 조정)
  focalLength: 500,         // 카메라 캘리브레이션 필요
  imageWidth: 640,
  imageHeight: 480
});

console.log('[HeightEstimator] 모듈 로드 완료');
