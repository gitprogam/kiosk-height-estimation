# 신장 추정 기능 통합 완료 가이드

## 개요

R&E 키오스크 프로젝트에 **신장 추정(Height Estimation)** 기능이 완전히 통합되었습니다. 이 문서는 새로운 기능의 사용 방법, 테스트 방법, 그리고 기존 코드와의 통합 방법을 설명합니다.

## 추가된 파일 목록

### 1. 핵심 모듈

| 파일 | 설명 |
|------|------|
| `static/height_estimation.js` | 신장 추정 알고리즘 구현 (HeightEstimator 클래스) |
| `static/height_age_integration.js` | 신장과 연령 통합 모듈 (UserCharacteristicsDetector 클래스) |
| `static/height_calibration.js` | 카메라 캘리브레이션 UI (HeightCalibrationUI 클래스) |
| `static/height_responsive_ui.js` | 신장 기반 반응형 UI 조정 (HeightResponsiveUI 클래스) |

### 2. 문서

| 파일 | 설명 |
|------|------|
| `HEIGHT_ESTIMATION_GUIDE.md` | 신장 추정 기능 상세 가이드 |
| `HEIGHT_FEATURE_INTEGRATION.md` | 본 문서 (통합 가이드) |

## 주요 기능

### 1. 신장 추정 (Height Estimation)

카메라를 통해 사용자의 신장을 자동으로 추정합니다.

```javascript
// 포즈 감지 시 신장 추정
const result = heightEstimator.estimateHeightFromPose(pose);
console.log(result);
// {
//   height: 1.75,           // 추정된 신장 (미터)
//   confidence: 0.92,       // 신뢰도 (0~1)
//   details: {
//     rawHeight: 1.748,
//     distance: 2.1,
//     headAngle: 5.2,
//     validKeypoints: 7,
//     readingCount: 5
//   }
// }
```

### 2. 신장 범주 분류

추정된 신장을 기반으로 사용자를 분류합니다.

```javascript
const category = heightEstimator.classifyHeightCategory(1.75);
// 반환값: 'child' | 'teen' | 'adult' | 'senior'
```

**분류 기준**

| 카테고리 | 신장 범위 | 설명 |
|---------|---------|------|
| child | < 130cm | 어린이 |
| teen | 130~160cm | 청소년 |
| adult | 160~185cm | 성인 |
| senior | ≥ 185cm | 고신장 |

### 3. 신장 & 연령 통합

신장과 연령 정보를 결합하여 사용자의 종합적인 특성을 파악합니다.

```javascript
// 사용자 프로필 업데이트
userCharacteristicsDetector.updateUserProfile(
  { age: 35, confidence: 0.85 },      // 연령 데이터
  { height: 1.75, confidence: 0.92 }  // 신장 데이터
);

// 최종 카테고리 조회
console.log(userCharacteristicsDetector.userProfile.combinedCategory);
// 'adult' 또는 'senior-short', 'child-tall' 등
```

### 4. 반응형 UI 조정

신장 카테고리에 따라 UI를 동적으로 조정합니다.

```javascript
// 신장 기반 전체 UI 테마 적용
heightResponsiveUI.applyCompleteTheme('adult', 1.75);

// 또는 개별 조정
heightResponsiveUI.adjustFontSizes('adult');
heightResponsiveUI.applyColorTheme('adult');
heightResponsiveUI.applyResponsiveLayout('adult', 1.75);
```

### 5. 카메라 캘리브레이션

카메라 파라미터를 자동으로 조정하여 신장 추정 정확도를 향상시킵니다.

```javascript
// 캘리브레이션 UI 열기
heightCalibrationUI.openCalibration();

// 또는 수동 캘리브레이션
heightEstimator.calibrate(2.0, 300);  // 2m 거리, 300px 높이
```

## 사용 방법

### 기본 통합 (권장)

#### Step 1: HTML에서 모듈 로드

```html
<!-- index.html에 이미 추가됨 -->
<script src="static/height_estimation.js"></script>
<script src="static/height_age_integration.js"></script>
<script src="static/height_calibration.js"></script>
<script src="static/height_responsive_ui.js"></script>
```

#### Step 2: age_detection.js에서 포즈 감지 콜백 수정

```javascript
// age_detection.js의 포즈 감지 콜백 함수에 추가

async function onPoseDetected(pose, detectedAge, ageConfidence) {
  // 기존 연령 감지 코드...
  
  // 신장 추정 추가
  if (heightEstimator && pose) {
    const heightResult = heightEstimator.estimateHeightFromPose(pose);
    
    // 신뢰도가 충분한 경우만 업데이트
    if (heightResult.height && heightResult.confidence > 0.5) {
      // 사용자 프로필 업데이트
      userCharacteristicsDetector.updateUserProfile(
        { age: detectedAge, confidence: ageConfidence },
        heightResult
      );
      
      // UI 적용
      userCharacteristicsDetector.applyUIParams(document.body);
      heightResponsiveUI.applyCompleteTheme(
        userCharacteristicsDetector.userProfile.combinedCategory,
        heightResult.height
      );
      
      // 디버깅 정보 표시 (선택사항)
      console.log('[Pose Detection] 신장 추정 완료:', heightResult);
    }
  }
}
```

#### Step 3: 캘리브레이션 버튼 추가 (선택사항)

```html
<!-- index.html의 헤더에 추가 -->
<button class="btn secondary" id="calibrationBtn">📏 캘리브레이션</button>

<script>
document.getElementById('calibrationBtn')?.addEventListener('click', () => {
  heightCalibrationUI.openCalibration();
});
</script>
```

## 테스트 방법

### 1. 브라우저 콘솔에서 테스트

```javascript
// 신장 추정기 상태 확인
console.log(heightEstimator.getStatus());

// 사용자 프로필 확인
userCharacteristicsDetector.displayProfileInfo();

// 반응형 UI 상태 확인
console.log(heightResponsiveUI.getStatus());
```

### 2. 수동 테스트

1. **카메라 캘리브레이션**
   - 헤더의 "📏 캘리브레이션" 버튼 클릭
   - 거리 입력 (예: 2.0m)
   - 신장 입력 (예: 170cm)
   - 카메라 앞에 서서 포즈 감지
   - 결과 확인 및 저장

2. **신장 추정 테스트**
   - "📷 카메라" 버튼 클릭
   - 카메라 앞에 정자세로 서기
   - 콘솔에서 신장 추정 결과 확인
   - UI가 신장에 따라 자동으로 조정되는지 확인

3. **반응형 UI 테스트**
   - 브라우저 개발자 도구 → 콘솔
   - 다음 코드 실행:
   ```javascript
   // 어린이 모드 테스트
   heightResponsiveUI.applyCompleteTheme('child', 1.2);
   
   // 성인 모드 테스트
   heightResponsiveUI.applyCompleteTheme('adult', 1.75);
   
   // 노인 모드 테스트
   heightResponsiveUI.applyCompleteTheme('senior', 1.9);
   ```

### 3. 자동 테스트 (개발자용)

```javascript
// 테스트 함수
function testHeightEstimation() {
  console.log('=== 신장 추정 테스트 시작 ===');
  
  // 1. 모듈 로드 확인
  console.assert(typeof HeightEstimator !== 'undefined', 'HeightEstimator 로드 실패');
  console.assert(typeof UserCharacteristicsDetector !== 'undefined', 'UserCharacteristicsDetector 로드 실패');
  console.assert(typeof HeightResponsiveUI !== 'undefined', 'HeightResponsiveUI 로드 실패');
  
  // 2. 인스턴스 생성 확인
  console.assert(heightEstimator !== null, 'heightEstimator 인스턴스 생성 실패');
  console.assert(userCharacteristicsDetector !== null, 'userCharacteristicsDetector 인스턴스 생성 실패');
  console.assert(heightResponsiveUI !== null, 'heightResponsiveUI 인스턴스 생성 실패');
  
  // 3. 신장 범주 분류 테스트
  const testHeights = [1.2, 1.5, 1.75, 1.9];
  testHeights.forEach(h => {
    const category = heightEstimator.classifyHeightCategory(h);
    console.log(`신장 ${(h * 100).toFixed(0)}cm → ${category}`);
  });
  
  // 4. UI 파라미터 테스트
  const categories = ['child', 'teen', 'adult', 'senior'];
  categories.forEach(cat => {
    const params = heightEstimator.getUIAdjustmentParams(1.75);
    console.log(`${cat} 모드 UI 파라미터:`, params);
  });
  
  console.log('=== 테스트 완료 ===');
}

// 테스트 실행
testHeightEstimation();
```

## 성능 최적화

### 1. 포즈 감지 빈도 조절

```javascript
// age_detection.js에서 포즈 감지 빈도 조절
const POSE_DETECTION_INTERVAL = 500; // 500ms마다 포즈 감지

// 신장 추정은 높은 신뢰도일 때만 업데이트
if (heightResult.confidence > 0.7) {
  userCharacteristicsDetector.updateUserProfile(ageData, heightResult);
}
```

### 2. 이동 평균을 통한 노이즈 감소

```javascript
// HeightEstimator는 자동으로 이동 평균 계산
// maxReadings 파라미터로 조절 가능
heightEstimator.maxReadings = 10;  // 최근 10개 측정값의 평균 사용
```

### 3. 메모리 관리

```javascript
// 필요시 추정 결과 초기화
heightEstimator.reset();
userCharacteristicsDetector.reset();
```

## 문제 해결

### 문제 1: 신장이 감지되지 않음

**원인**: 포즈 감지 실패 또는 신뢰도 부족

**해결책**:
```javascript
// 신뢰도 임계값 낮추기
const result = heightEstimator.estimateHeightFromPose(pose);
if (result.confidence > 0.3) {  // 0.5에서 0.3으로 낮춤
  // 처리
}

// 또는 카메라 캘리브레이션 재실행
heightCalibrationUI.openCalibration();
```

### 문제 2: UI가 변경되지 않음

**원인**: 모듈 로드 순서 문제 또는 DOM 요소 미존재

**해결책**:
```javascript
// 모듈 로드 확인
console.log(typeof heightResponsiveUI);  // 'object'여야 함

// DOM 요소 확인
console.log(document.querySelector('main'));  // null이 아니어야 함

// 수동으로 UI 적용
heightResponsiveUI.applyCompleteTheme('adult', 1.75);
```

### 문제 3: 신장 추정 정확도 낮음

**원인**: 카메라 캘리브레이션 오류 또는 자세 문제

**해결책**:
```javascript
// 1. 카메라 캘리브레이션 재실행
heightCalibrationUI.openCalibration();

// 2. 카메라 설치 높이 확인 및 조정
heightEstimator.cameraHeight = 1.6;  // 실제 높이로 설정

// 3. 사용자 자세 확인
// - 정자세로 서기
// - 카메라로부터 1.5m ~ 2.5m 거리 유지
// - 밝은 환경에서 테스트
```

## 향후 개선 계획

- [ ] 3D 포즈 추정을 통한 정확도 향상
- [ ] 다중 카메라 지원
- [ ] 휠체어 사용자 감지 및 UI 최적화
- [ ] 음성 안내 기능 추가
- [ ] 머신러닝 기반 신장 보정
- [ ] 실시간 신장 변화 추적

## 참고 자료

- [신장 추정 상세 가이드](HEIGHT_ESTIMATION_GUIDE.md)
- [작품설명서](advanced_work_description.md)
- [MediaPipe Pose 문서](https://google.github.io/mediapipe/solutions/pose.html)

## 변경 사항 요약

### 추가된 파일
- `static/height_estimation.js` (272줄)
- `static/height_age_integration.js` (240줄)
- `static/height_calibration.js` (380줄)
- `static/height_responsive_ui.js` (450줄)
- `HEIGHT_ESTIMATION_GUIDE.md`
- `HEIGHT_FEATURE_INTEGRATION.md` (본 문서)

### 수정된 파일
- `index.html`: 신장 추정 모듈 스크립트 4개 추가

### 총 코드 라인 수
- 추가: ~1,342줄
- 수정: 4줄

## 라이선스

이 기능은 R&E 프로젝트의 일부이며, 기존 라이선스를 따릅니다.

---

**작성일**: 2026년 4월 28일  
**버전**: 1.0.0  
**상태**: 완료 및 테스트 준비
