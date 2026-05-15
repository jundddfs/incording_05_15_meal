import urllib.request
import urllib.parse
import json
from datetime import datetime
import re

def get_meal(date_str=None):
    # 자운고등학교 학교 및 관할 교육청 정보
    ATPT_OFCDC_SC_CODE = 'B10' # 서울특별시교육청
    SD_SCHUL_CODE = '7010703'   # 자운고등학교
    
    if date_str is None:
        date_str = datetime.now().strftime("%Y%m%d")
        
    url = f"https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE={ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE={SD_SCHUL_CODE}&MLSV_YMD={date_str}"
    
    try:
        request = urllib.request.Request(url)
        response = urllib.request.urlopen(request)
        rescode = response.getcode()
        
        if rescode == 200:
            response_body = response.read()
            data = json.loads(response_body.decode('utf-8'))
            
            if "mealServiceDietInfo" in data:
                print(f"\n=== {date_str[:4]}년 {date_str[4:6]}월 {date_str[6:]}일 자운고등학교 급식 ===")
                meal_rows = data["mealServiceDietInfo"][1]["row"]
                for meal in meal_rows:
                    meal_type = meal['MMEAL_SC_NM'] # 예: 조식, 중식, 석식
                    menu = meal['DDISH_NM']
                    calorie = meal['CAL_INFO']
                    
                    print(f"\n[{meal_type}] - {calorie}")
                    
                    raw_menus = menu.split('<br/>')
                    for item in raw_menus:
                        # 메뉴 문자열 정리 (알레르기 정보 및 특수문자 제거)
                        # "1.5.6." 같은 형식의 알레르기 번호 제거 및 불필요한 기호 제거
                        item_clean = re.sub(r'[0-9]+\.', '', item)
                        item_clean = re.sub(r'\(\)', '', item_clean)
                        item_clean = item_clean.replace('*', '').strip()
                        
                        if item_clean:
                            print(f"- {item_clean}")
                print("\n==============================================")
            else:
                print(f"\n{date_str[:4]}년 {date_str[4:6]}월 {date_str[6:]}일에는 등록된 급식 정보가 없습니다.")
        else:
            print("API 호출 에러 발생:", rescode)
            
    except Exception as e:
        print("급식 정보를 불러오는 중 에러가 발생했습니다:", e)

if __name__ == "__main__":
    print(f"오늘은 {datetime.now().strftime('%Y년 %m월 %d일')}입니다.")
    print("조회할 날짜를 8자리로 입력하세요 (예: 20260515)")
    print("엔터를 누르면 오늘 날짜의 급식을 조회합니다:")
    user_input = input().strip()
    
    if user_input:
        if user_input.isdigit() and len(user_input) == 8:
            get_meal(user_input)
        else:
            print("날짜 형식이 올바르지 않습니다. YYYYMMDD 형식(8자리 숫자)으로 입력해주세요.")
    else:
        get_meal()
