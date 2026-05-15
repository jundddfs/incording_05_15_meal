document.addEventListener('DOMContentLoaded', () => {
    const ATPT_OFCDC_SC_CODE = 'B10';
    const SD_SCHUL_CODE = '7010703';
    
    const mealContainer = document.getElementById('mealContainer');
    const todayText = document.getElementById('todayText');
    
    // 오늘 며칠인지 표시
    const today = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    todayText.innerText = `오늘은 ${today.toLocaleDateString('ko-KR', options)}입니다`;
    
    // 오늘 날짜 ISO 생성 (로컬 시간 기준)
    const offset = today.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(today - offset)).toISOString().split('T')[0];
    
    // Flatpickr 달력 인라인 모드로 초기화 (시작하자마자 노출)
    flatpickr("#datePicker", {
        inline: true,
        locale: "ko",
        defaultDate: localISOTime,
        onChange: function(selectedDates, dateStr, instance) {
            // 달력에서 날짜 클릭 시 해당 급식 로드
            const selectedDate = dateStr.replace(/-/g, '');
            if(selectedDate) {
                fetchMealData(selectedDate);
            }
        }
    });

    // 시작하자마자 오늘 날짜 급식 로드
    fetchMealData(localISOTime.replace(/-/g, ''));
    
    function fetchMealData(dateStr) {
        mealContainer.innerHTML = `
            <div class="loader-container" id="loader">
                <div class="spinner"></div>
            </div>
        `;
        
        const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${SD_SCHUL_CODE}&MLSV_YMD=${dateStr}`;
        
        fetch(url)
            .then(res => res.json())
            .then(data => {
                mealContainer.innerHTML = '';
                if (data.mealServiceDietInfo && data.mealServiceDietInfo[1].row) {
                    const meals = data.mealServiceDietInfo[1].row;
                    meals.forEach(meal => {
                        mealContainer.appendChild(createMealCard(meal));
                    });
                } else {
                    mealContainer.innerHTML = `
                        <div class="no-data">
                            <p>선택하신 날짜에는 등록된 급식 정보가 없어요. 😋</p>
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error("API Error:", error);
                mealContainer.innerHTML = `
                    <div class="no-data" style="color: #ef4444;">
                        <p>급식 정보를 불러오는 중 에러가 발생했습니다.</p>
                    </div>
                `;
            });
    }
    
    function createMealCard(mealData) {
        const mealType = mealData.MMEAL_SC_NM; 
        const calorie = mealData.CAL_INFO; 
        const rawMenu = mealData.DDISH_NM; 
        
        // 메뉴 분리 및 파싱 (알레르기 뱃지 처리)
        const menuItems = rawMenu.split('<br/>').map(item => {
            // 연속된 숫자+마침표 (예: "1.2.5.") 추출
            const match = item.match(/([0-9]+\.)+/g);
            let allergyNums = "";
            let cleanItem = item;
            
            if (match) {
                allergyNums = match[0];
                // 음식 이름에서 알레르기 숫자 및 불필요한 기호 제거
                cleanItem = cleanItem.replace(match[0], '');
            }
            
            cleanItem = cleanItem.replace(/\(\)/g, '').replace(/\*/g, '').trim();
            
            // 알레르기가 존재하면 예쁜 뱃지로 변환
            if(allergyNums) {
                // "1.2.5." -> "1, 2, 5" 포맷팅
                const formattedAllergy = allergyNums.split('.').filter(n => n !== "").join(', ');
                return `${cleanItem} <span class="allergy-badge">알레르기: ${formattedAllergy}</span>`;
            } else {
                return cleanItem;
            }
        }).filter(item => item.length > 0);
        
        let cardHeaderStyle = "color: #ec4899;";
        let cardBgStyle = "rgba(236, 72, 153, 0.1);";
        let bulletColorStyle = "color: #ec4899;";
        
        if (mealType.includes("조식")) {
            cardHeaderStyle = "color: #3b82f6;";
            cardBgStyle = "rgba(59, 130, 246, 0.15);";
            bulletColorStyle = "color: #3b82f6;";
        } else if (mealType.includes("중식")) {
            cardHeaderStyle = "color: #8b5cf6;";
            cardBgStyle = "rgba(139, 92, 246, 0.15);";
            bulletColorStyle = "color: #8b5cf6;";
        }

        const card = document.createElement('div');
        card.className = 'meal-card';
        
        let ulHtml = `<ul class="menu-list" style="padding-left: 1rem;">`;
        menuItems.forEach(menu => {
            ulHtml += `<li class="menu-item"><span style="${bulletColorStyle} margin-right: 8px;">•</span>${menu}</li>`;
        });
        ulHtml += `</ul>`;
        
        card.innerHTML = `
            <div class="meal-type">
                <h2 style="${cardHeaderStyle}">${mealType}</h2>
                <span class="calorie" style="${cardHeaderStyle} background: ${cardBgStyle}">${calorie}</span>
            </div>
            ${ulHtml}
        `;
        
        return card;
    }
});
