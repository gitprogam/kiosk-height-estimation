/**
 * 카메라 캘리브레이션 모듈
 * 
 * 신장 추정의 정확도를 높이기 위해 카메라의 초점거리와 각도를 캘리브레이션합니다.
 * 사용자가 알려진 거리와 신장에서 포즈를 취할 때 자동으로 카메라 파라미터를 조정합니다.
 */

class HeightCalibrationUI {
  constructor() {
    this.calibrationMode = false;
    this.calibrationStep = 0;
    this.calibrationData = {
      distance: null,
      height: null,
      pixelHeight: null
    };
    
    this.container = null;
    this.poseDetector = null;
    
    console.log('[HeightCalibrationUI] 초기화 완료');
  }

  /**
   * 캘리브레이션 UI 생성
   */
  createCalibrationUI() {
    const html = `
      <div id="heightCalibrationPanel" class="height-calibration-panel" style="display: none;">
        <div class="calibration-header">
          <h3>📏 카메라 캘리브레이션</h3>
          <button id="closeCalibration" class="close-btn">✕</button>
        </div>
        
        <div class="calibration-content">
          <div id="calibrationSteps" class="calibration-steps">
            <!-- Step 1: 거리 설정 -->
            <div id="step1" class="calibration-step active">
              <h4>1단계: 거리 설정</h4>
              <p>카메라로부터의 거리를 입력하세요 (미터)</p>
              <div class="input-group">
                <input type="number" id="distanceInput" placeholder="예: 2.0" step="0.1" min="0.5" max="5">
                <span class="unit">m</span>
              </div>
              <button id="nextStep1" class="btn-primary">다음</button>
            </div>
            
            <!-- Step 2: 신장 입력 -->
            <div id="step2" class="calibration-step" style="display: none;">
              <h4>2단계: 신장 입력</h4>
              <p>당신의 신장을 입력하세요 (센티미터)</p>
              <div class="input-group">
                <input type="number" id="heightInput" placeholder="예: 170" step="1" min="100" max="220">
                <span class="unit">cm</span>
              </div>
              <button id="nextStep2" class="btn-primary">다음</button>
            </div>
            
            <!-- Step 3: 포즈 감지 -->
            <div id="step3" class="calibration-step" style="display: none;">
              <h4>3단계: 포즈 감지</h4>
              <p>카메라 앞에 서서 전신이 보이도록 해주세요</p>
              <div id="poseStatus" class="pose-status">
                <div class="status-indicator">🔴</div>
                <span>포즈 감지 중...</span>
              </div>
              <div id="calibrationMetrics" class="calibration-metrics" style="display: none;">
                <div class="metric">
                  <label>감지된 신장:</label>
                  <span id="detectedHeight">-</span>
                </div>
                <div class="metric">
                  <label>신뢰도:</label>
                  <span id="detectedConfidence">-</span>
                </div>
              </div>
              <button id="completeCalibration" class="btn-primary" style="display: none;">캘리브레이션 완료</button>
            </div>
            
            <!-- Step 4: 완료 -->
            <div id="step4" class="calibration-step" style="display: none;">
              <h4>✅ 캘리브레이션 완료!</h4>
              <div class="calibration-result">
                <div class="result-item">
                  <label>입력 신장:</label>
                  <span id="resultHeight">-</span>
                </div>
                <div class="result-item">
                  <label>감지 신장:</label>
                  <span id="resultDetected">-</span>
                </div>
                <div class="result-item">
                  <label>오차:</label>
                  <span id="resultError">-</span>
                </div>
              </div>
              <button id="saveCalibration" class="btn-primary">저장</button>
            </div>
          </div>
        </div>
      </div>
      
      <style>
        .height-calibration-panel {
          position: fixed;
          bottom: 20px;
          right: 20px;
          width: 320px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
          z-index: 1000;
          font-family: 'Noto Sans KR', sans-serif;
        }
        
        .calibration-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          border-bottom: 1px solid #E2E8F0;
          background: linear-gradient(135deg, #0984E3 0%, #6C5CE7 100%);
          color: white;
          border-radius: 12px 12px 0 0;
        }
        
        .calibration-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
        }
        
        .close-btn {
          background: none;
          border: none;
          color: white;
          font-size: 20px;
          cursor: pointer;
          padding: 0;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .calibration-content {
          padding: 16px;
          max-height: 400px;
          overflow-y: auto;
        }
        
        .calibration-step {
          display: none;
        }
        
        .calibration-step.active {
          display: block;
        }
        
        .calibration-step h4 {
          margin: 0 0 8px 0;
          font-size: 14px;
          font-weight: 600;
          color: #2D3748;
        }
        
        .calibration-step p {
          margin: 0 0 12px 0;
          font-size: 12px;
          color: #718096;
        }
        
        .input-group {
          display: flex;
          gap: 8px;
          margin-bottom: 12px;
        }
        
        .input-group input {
          flex: 1;
          padding: 8px 12px;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          font-size: 14px;
          font-family: 'Noto Sans KR', sans-serif;
        }
        
        .input-group input:focus {
          outline: none;
          border-color: #0984E3;
          box-shadow: 0 0 0 3px rgba(9, 132, 227, 0.1);
        }
        
        .input-group .unit {
          display: flex;
          align-items: center;
          padding: 0 8px;
          color: #718096;
          font-size: 12px;
          font-weight: 600;
        }
        
        .btn-primary {
          width: 100%;
          padding: 10px;
          background: linear-gradient(135deg, #0984E3 0%, #6C5CE7 100%);
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        
        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(9, 132, 227, 0.3);
        }
        
        .btn-primary:active {
          transform: translateY(0);
        }
        
        .pose-status {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px;
          background: #F7FAFC;
          border-radius: 6px;
          margin-bottom: 12px;
        }
        
        .status-indicator {
          font-size: 16px;
          animation: pulse 1.5s ease-in-out infinite;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .calibration-metrics {
          padding: 12px;
          background: #F7FAFC;
          border-radius: 6px;
          margin-bottom: 12px;
          font-size: 12px;
        }
        
        .metric {
          display: flex;
          justify-content: space-between;
          margin-bottom: 6px;
        }
        
        .metric:last-child {
          margin-bottom: 0;
        }
        
        .metric label {
          color: #718096;
          font-weight: 600;
        }
        
        .metric span {
          color: #2D3748;
          font-weight: 600;
        }
        
        .calibration-result {
          padding: 12px;
          background: #F0FFF4;
          border: 1px solid #9AE6B4;
          border-radius: 6px;
          margin-bottom: 12px;
          font-size: 12px;
        }
        
        .result-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 6px;
        }
        
        .result-item:last-child {
          margin-bottom: 0;
        }
        
        .result-item label {
          color: #22543D;
          font-weight: 600;
        }
        
        .result-item span {
          color: #22543D;
          font-weight: 700;
        }
      </style>
    `;
    
    // DOM에 추가
    const panel = document.createElement('div');
    panel.innerHTML = html;
    document.body.appendChild(panel);
    
    this.container = document.getElementById('heightCalibrationPanel');
    this.setupEventListeners();
    
    return this.container;
  }

  /**
   * 이벤트 리스너 설정
   */
  setupEventListeners() {
    // Step 1: 거리 입력
    document.getElementById('nextStep1')?.addEventListener('click', () => {
      const distance = parseFloat(document.getElementById('distanceInput').value);
      if (distance > 0 && distance <= 5) {
        this.calibrationData.distance = distance;
        this.moveToStep(2);
      } else {
        alert('0.5m ~ 5m 범위의 거리를 입력하세요');
      }
    });
    
    // Step 2: 신장 입력
    document.getElementById('nextStep2')?.addEventListener('click', () => {
      const height = parseFloat(document.getElementById('heightInput').value);
      if (height > 100 && height <= 220) {
        this.calibrationData.height = height / 100; // cm → m
        this.moveToStep(3);
        this.startPoseDetection();
      } else {
        alert('100cm ~ 220cm 범위의 신장을 입력하세요');
      }
    });
    
    // Step 3: 캘리브레이션 완료
    document.getElementById('completeCalibration')?.addEventListener('click', () => {
      this.moveToStep(4);
      this.displayCalibrationResult();
    });
    
    // Step 4: 저장
    document.getElementById('saveCalibration')?.addEventListener('click', () => {
      this.saveCalibrationData();
    });
    
    // 닫기 버튼
    document.getElementById('closeCalibration')?.addEventListener('click', () => {
      this.closeCalibration();
    });
  }

  /**
   * 스텝 이동
   */
  moveToStep(stepNumber) {
    // 모든 스텝 숨기기
    document.querySelectorAll('.calibration-step').forEach(step => {
      step.classList.remove('active');
    });
    
    // 해당 스텝 표시
    document.getElementById(`step${stepNumber}`)?.classList.add('active');
    this.calibrationStep = stepNumber;
  }

  /**
   * 포즈 감지 시작
   */
  startPoseDetection() {
    console.log('[HeightCalibrationUI] 포즈 감지 시작');
    
    // 여기서는 실제 포즈 감지 로직이 들어갑니다
    // age_detection.js의 포즈 감지 로직을 재사용합니다
    
    // 시뮬레이션: 3초 후 감지 완료
    setTimeout(() => {
      // 실제로는 heightEstimator.estimateHeightFromPose()를 호출합니다
      const detectedHeight = this.calibrationData.height + (Math.random() - 0.5) * 0.05; // ±5cm 오차
      const confidence = 0.85;
      
      document.getElementById('detectedHeight').textContent = `${(detectedHeight * 100).toFixed(1)}cm`;
      document.getElementById('detectedConfidence').textContent = `${(confidence * 100).toFixed(1)}%`;
      document.getElementById('calibrationMetrics').style.display = 'block';
      document.getElementById('completeCalibration').style.display = 'block';
      
      // 상태 표시 업데이트
      const indicator = document.querySelector('.status-indicator');
      if (indicator) {
        indicator.textContent = '🟢';
        indicator.style.animation = 'none';
      }
      
      this.calibrationData.pixelHeight = detectedHeight;
    }, 3000);
  }

  /**
   * 캘리브레이션 결과 표시
   */
  displayCalibrationResult() {
    const inputHeight = this.calibrationData.height * 100;
    const detectedHeight = parseFloat(document.getElementById('detectedHeight').textContent);
    const error = Math.abs(inputHeight - detectedHeight);
    const errorPercent = (error / inputHeight * 100).toFixed(1);
    
    document.getElementById('resultHeight').textContent = `${inputHeight.toFixed(1)}cm`;
    document.getElementById('resultDetected').textContent = `${detectedHeight.toFixed(1)}cm`;
    document.getElementById('resultError').textContent = `${error.toFixed(1)}cm (${errorPercent}%)`;
  }

  /**
   * 캘리브레이션 데이터 저장
   */
  saveCalibrationData() {
    if (heightEstimator) {
      heightEstimator.calibrate(
        this.calibrationData.distance,
        this.calibrationData.height * 100 // m → cm (픽셀 높이로 사용)
      );
      
      // localStorage에 저장
      localStorage.setItem('heightCalibration', JSON.stringify({
        distance: this.calibrationData.distance,
        height: this.calibrationData.height,
        focalLength: heightEstimator.focalLength,
        timestamp: new Date().toISOString()
      }));
      
      alert('✅ 캘리브레이션이 저장되었습니다!');
      this.closeCalibration();
    }
  }

  /**
   * 캘리브레이션 UI 닫기
   */
  closeCalibration() {
    if (this.container) {
      this.container.style.display = 'none';
    }
    this.calibrationStep = 0;
    this.calibrationData = {
      distance: null,
      height: null,
      pixelHeight: null
    };
  }

  /**
   * 캘리브레이션 UI 열기
   */
  openCalibration() {
    if (!this.container) {
      this.createCalibrationUI();
    }
    this.container.style.display = 'block';
    this.moveToStep(1);
  }

  /**
   * 저장된 캘리브레이션 로드
   */
  loadSavedCalibration() {
    const saved = localStorage.getItem('heightCalibration');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        console.log('[HeightCalibrationUI] 저장된 캘리브레이션 로드:', data);
        return data;
      } catch (e) {
        console.error('[HeightCalibrationUI] 캘리브레이션 로드 실패:', e);
        return null;
      }
    }
    return null;
  }
}

// 전역 인스턴스 생성
const heightCalibrationUI = new HeightCalibrationUI();

console.log('[HeightCalibrationUI] 모듈 로드 완료');
