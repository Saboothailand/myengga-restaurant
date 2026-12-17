export const qrSessionCopy={
 intro:{ko:'테이블별 QR을 발급하고 손님 주문 접수 상태를 관리하세요.',en:'Issue table QR codes and manage guest ordering at a glance.',th:'ออก QR ประจำโต๊ะและจัดการสถานะการรับออเดอร์ลูกค้า'},
 total:{ko:'전체 테이블',en:'All tables',th:'โต๊ะทั้งหมด'},open:{ko:'주문 접수 중',en:'Accepting orders',th:'กำลังรับออเดอร์'},closed:{ko:'세션 닫힘',en:'Session closed',th:'ปิดเซสชัน'},
 floor:{ko:'{n}층',en:'Floor {n}',th:'ชั้น {n}'},allFloors:{ko:'전체 층',en:'All floors',th:'ทุกชั้น'},table:{ko:'테이블 {n}',en:'Table {n}',th:'โต๊ะ {n}'},
 search:{ko:'테이블 검색',en:'Find a table',th:'ค้นหาโต๊ะ'},searchHint:{ko:'테이블 번호 검색',en:'Search by table number',th:'ค้นหาด้วยหมายเลขโต๊ะ'},clear:{ko:'검색 지우기',en:'Clear search',th:'ล้างการค้นหา'},
 assigned:{ko:'발급 담당 직원',en:'Assign new QR codes to',th:'พนักงานผู้รับผิดชอบ QR ใหม่'},signedIn:{ko:'현재 로그인 계정',en:'Signed-in account',th:'บัญชีที่เข้าสู่ระบบ'},staff:{ko:'담당 직원',en:'Assigned staff',th:'พนักงานผู้รับผิดชอบ'},unassigned:{ko:'미지정',en:'Unassigned',th:'ยังไม่ระบุ'},
 staffTitle:{ko:'담당 직원을 등록해 주세요',en:'Add your service staff',th:'เพิ่มพนักงานผู้รับผิดชอบ'},staffNote:{ko:'직원을 등록하면 QR 발급 시 담당자를 지정할 수 있습니다.',en:'Register employees to assign them when issuing a QR code.',th:'ลงทะเบียนพนักงานเพื่อระบุผู้รับผิดชอบเมื่อออก QR'},register:{ko:'직원 등록',en:'Add staff',th:'เพิ่มพนักงาน'},
 refresh:{ko:'새로고침',en:'Refresh',th:'รีเฟรช'},showing:{ko:'{n}개 테이블',en:'{n} tables',th:'{n} โต๊ะ'},
 beforeOpen:{ko:'QR을 발급하면 손님이 주문할 수 있습니다.',en:'Issue a QR code to start guest ordering.',th:'ออก QR เพื่อให้ลูกค้าเริ่มสั่งอาหาร'},
 show:{ko:'QR 보기',en:'View QR',th:'ดู QR'},issue:{ko:'QR 발급',en:'Issue QR',th:'ออก QR'},end:{ko:'접수 종료',en:'Close session',th:'ปิดรับออเดอร์'},expires:{ko:'만료 시각',en:'Expires at',th:'หมดอายุเวลา'},
 noMatch:{ko:'검색 조건에 맞는 테이블이 없습니다.',en:'No tables match your search.',th:'ไม่พบโต๊ะที่ตรงกับการค้นหา'},noTables:{ko:'등록된 테이블이 없습니다.',en:'No tables have been registered.',th:'ยังไม่มีโต๊ะที่ลงทะเบียน'},setupTables:{ko:'테이블 관리',en:'Manage tables',th:'จัดการโต๊ะ'},
 closeQuestion:{ko:'이 테이블의 손님 주문 접수를 종료할까요?',en:'Stop taking guest orders for this table?',th:'ต้องการหยุดรับออเดอร์ลูกค้าสำหรับโต๊ะนี้หรือไม่?'},
 qrCode:{ko:'{table} 손님 주문 QR 코드',en:'Guest ordering QR code for {table}',th:'QR สั่งอาหารสำหรับ {table}'},
 scan:{ko:'손님이 스캔하면 이 테이블의 주문 메뉴가 열립니다.',en:'Guests can scan to open the ordering menu for this table.',th:'ลูกค้าสแกนเพื่อเปิดเมนูสั่งอาหารของโต๊ะนี้'},
 issued:{ko:'발급 시각',en:'Issued at',th:'เวลาออก QR'},openMenu:{ko:'손님 메뉴 열기',en:'Open guest menu',th:'เปิดเมนูลูกค้า'},print:{ko:'80mm QR 인쇄',en:'Print QR · 80mm',th:'พิมพ์ QR · 80 มม.'},close:{ko:'닫기',en:'Close',th:'ปิด'},closedNote:{ko:'종료한 QR로는 새 주문을 받을 수 없습니다.',en:'A closed QR code cannot accept new orders.',th:'QR ที่ปิดแล้วจะไม่สามารถรับออเดอร์ใหม่ได้'}
};
export function qrText(key,language='ko',data={}){let value=qrSessionCopy[key]?.[language]||qrSessionCopy[key]?.ko||key;for(const[k,v]of Object.entries(data))value=value.replaceAll('{'+k+'}',String(v));return value;}
