export const practice = {
  id: 'toan-ngan-v1', title: 'Toán · Khởi động', subject: 'Toán', duration: 480,
  questions: [
    {type:'choice', prompt:'Một thư viện có 160 chỗ ngồi. Buổi sáng có 40% số chỗ đã được sử dụng. Còn bao nhiêu chỗ trống?', options:['64','80','96','120'], key:2, max:3, topic:'Tỉ lệ phần trăm', hint:'Tính tỉ lệ chỗ còn trống trước khi tính số chỗ.', explanation:'Còn 60% số chỗ. Lấy 160 × 0,6 = 96.'},
    {type:'boolean', prompt:'Cho hàm số f(x) = 2x − 4. Xác định đúng hoặc sai cho từng mệnh đề.', options:['f(0) = −4','f(2) = 0','f giảm trên ℝ','Đồ thị cắt trục tung tại (0, 4)'], key:[true,true,false,false], scale:[0,0.25,0.5,1,4], max:4, topic:'Hàm số bậc nhất', hint:'Thay x vào biểu thức. Dấu của hệ số đứng trước x cho biết chiều biến thiên.', explanation:'f(0) = −4 và f(2) = 0. Hệ số góc 2 dương nên hàm tăng. Tung độ giao điểm với trục tung là −4.'},
    {type:'number', prompt:'Một túi có 3 bi xanh và 5 bi đỏ. Rút ngẫu nhiên một bi. Viết xác suất rút được bi xanh dưới dạng số thập phân.', key:0.375, max:3, topic:'Xác suất', hint:'Chia số kết quả thuận lợi cho tổng số kết quả đồng khả năng.', explanation:'Có 3 kết quả thuận lợi trong 8 kết quả đồng khả năng. Xác suất là 3/8 = 0,375.'},
    {type:'essay', prompt:'Giải thích vì sao hàm số f(x) = 2x − 4 tăng trên ℝ.', topic:'Lập luận toán học', hint:'So sánh f(b) và f(a) khi b > a.', explanation:'Khi b > a, ta có f(b) − f(a) = 2(b − a) > 0. Vậy f(b) > f(a).'},
  ]
};

export const functionsPractice = {
  id:'toan-ham-so-v1', title:'Toán · Hàm số và tối ưu', subject:'Toán', duration:720,
  questions:[
    {type:'choice', prompt:'Đồ thị hàm số y = 3 − 2/(x + 1) có tiệm cận ngang nào?', options:['y = 2','y = 3','x = −1','y = −2'], key:1, max:1, topic:'Tiệm cận', hint:'Xét giới hạn của phân thức khi x tiến ra vô cực.', explanation:'2/(x + 1) tiến về 0, nên tiệm cận ngang là y = 3.'},
    {type:'choice', prompt:'Hàm số f(x) = x³ − 12x đồng biến trên khoảng nào dưới đây?', options:['(−2; 2)','(−1; 1)','(2; +∞)','(0; 2)'], key:2, max:1, topic:'Đồng biến', hint:'Tìm nơi đạo hàm 3x² − 12 dương.', explanation:'f′(x) = 3(x² − 4) dương khi x < −2 hoặc x > 2. Trong các lựa chọn, (2; +∞) đúng.'},
    {type:'boolean', prompt:'Cho f(x) = x² − 4x + 5. Xác định đúng hoặc sai.', options:['f′(2) = 0','Giá trị nhỏ nhất của f bằng 1','f đồng biến trên (−∞; 2)','Phương trình f(x) = 5 có hai nghiệm thực phân biệt'], key:[true,true,false,true], scale:[0,0.25,0.5,1,2], max:2, topic:'Đạo hàm và cực trị', hint:'Hoàn thành bình phương và xét dấu đạo hàm ở hai phía của 2.', explanation:'f′(x) = 2x − 4, nên f giảm khi x < 2. Ta có f(x) = (x − 2)² + 1. Phương trình f(x) = 5 có hai nghiệm 0 và 4.'},
    {type:'number', prompt:'Tìm giá trị nhỏ nhất của g(x) = x² − 6x + 14 trên đoạn [0; 5].', key:5, max:2, topic:'Giá trị nhỏ nhất', hint:'Kiểm tra điểm dừng nằm trong đoạn, cùng với hai đầu mút.', explanation:'g(x) = (x − 3)² + 5. Bình phương đạt 0 tại x = 3 thuộc đoạn, nên giá trị nhỏ nhất bằng 5.'},
    {type:'number', prompt:'Một hình chữ nhật có chu vi 28 m. Diện tích lớn nhất của hình chữ nhật, tính bằng mét vuông, bằng bao nhiêu?', key:49, max:2, topic:'Tối ưu diện tích', hint:'Gọi một cạnh là x, cạnh còn lại là 14 − x. Viết tích dưới dạng bình phương.', explanation:'Diện tích x(14 − x) = 49 − (x − 7)². Giá trị lớn nhất là 49 m² khi hai cạnh cùng bằng 7 m.'},
    {type:'number', prompt:'Chi phí của một nhóm, tính theo nghìn đồng, được mô hình hóa bởi C(x) = x² − 10x + 32 với 2 ≤ x ≤ 8. Tại giá trị x nào chi phí nhỏ nhất?', key:5, max:2, topic:'Tối ưu chi phí', hint:'Tìm nghiệm của C′(x) = 0 trong khoảng cho trước.', explanation:'C(x) = (x − 5)² + 7. Bình phương đạt 0 tại x = 5, nên chi phí nhỏ nhất đạt tại x = 5.'},
  ],
};

export const mixedPractice = {
  id:'toan-tong-hop-01-v1',
  title:'Toán · Bài luyện tổng hợp 01',
  subject:'Toán',
  duration:1800,
  questions:[
    {
      type:'choice', topic:'Đạo hàm và chuyển động', max:0.5, key:2,
      prompt:'Trong 4 giây đầu, tọa độ của một thiết bị trên đường ray là s(t) = t³ − 6t² + 12t (m). Tại thời điểm nào vận tốc bằng 0?',
      options:['t = 0','t = 1','t = 2','t = 4'],
      hint:'Đạo hàm theo thời gian cho vận tốc. Thử phân tích đạo hàm thành bình phương.',
      explanation:'Bước 1. Lấy v(t) = s′(t) = 3t² − 12t + 12.\nBước 2. Phân tích v(t) = 3(t − 2)². Bình phương bằng 0 duy nhất tại t = 2, nằm trong [0; 4].\nKết luận. Vận tốc bằng 0 tại giây thứ 2.',
    },
    {
      type:'choice', topic:'Xác suất có điều kiện', max:0.5, key:1,
      prompt:'Một câu lạc bộ có 12 học sinh, trong đó 5 em đã từng thi hùng biện. Chọn ngẫu nhiên lần lượt hai em, không hoàn lại. Biết em thứ nhất chưa từng thi, xác suất em thứ hai đã từng thi bằng bao nhiêu?',
      options:['5/12','5/11','4/11','7/11'],
      hint:'Sau khi đã biết kết quả lượt đầu, cập nhật tổng số học sinh và số học sinh thuận lợi.',
      explanation:'Bước 1. Loại em thứ nhất khỏi nhóm, còn 11 em.\nBước 2. Em đã chọn chưa từng thi nên cả 5 em từng thi vẫn còn. Mỗi em còn lại có cùng xác suất được chọn ở lượt hai.\nKết luận. Xác suất có điều kiện là 5/11.',
    },
    {
      type:'choice', topic:'Vectơ và vuông góc', max:0.5, key:3,
      prompt:'Hai lối đi thẳng trong không gian có các vectơ chỉ phương u = (2; −1; 1) và v = (a; 3; 1). Giá trị nào của a làm chúng có phương vuông góc?',
      options:['−2','−1','0','1'],
      hint:'Hai vectơ khác 0 có phương vuông góc khi tích vô hướng bằng 0.',
      explanation:'Bước 1. Tính u · v = 2a + (−1) × 3 + 1 × 1 = 2a − 2.\nBước 2. Đặt tích vô hướng bằng 0, suy ra a = 1.\nKiểm tra. Cả hai vectơ đều khác vectơ không, nên điều kiện đủ được thỏa mãn.',
    },
    {
      type:'choice', topic:'Tích phân và đơn vị', max:0.5, key:0,
      prompt:'Một bể nhận nước với lưu lượng q(t) = 2 + t/2 lít/phút trong 4 phút đầu. Bể không xả nước. Trong 4 phút đó lượng nước trong bể tăng bao nhiêu?',
      options:['12 lít','8 lít','10 lít','16 lít'],
      hint:'Tích phân lưu lượng theo thời gian cho lượng nước tăng.',
      explanation:'Bước 1. Lấy nguyên hàm Q(t) = 2t + t²/4.\nBước 2. Lượng nước tăng là Q(4) − Q(0) = 8 + 4 − 0 = 12.\nKiểm tra đơn vị. Lít/phút nhân với phút cho lít.',
    },
    {
      type:'choice', topic:'Tứ phân vị mẫu ghép nhóm', max:0.5, key:2,
      prompt:'Một mẫu 40 thời lượng có các nhóm [0; 10), [10; 20), [20; 30), [30; 40) với tần số lần lượt 6, 12, 15, 7. Theo công thức nội suy của mẫu ghép nhóm, tứ phân vị thứ ba Q₃ bằng bao nhiêu?',
      options:['20','24','28','30'],
      hint:'Tìm nhóm chứa vị trí 3n/4 bằng tần số tích lũy, rồi nội suy.',
      explanation:'Bước 1. Vị trí 3n/4 bằng 30. Tần số tích lũy là 6, 18, 33, 40, nên vị trí này nằm trong [20; 30).\nBước 2. Nội suy với cận dưới 20, độ rộng 10, tần số nhóm 15 và tần số trước nhóm 18.\nKết quả. Q₃ = 20 + [(30 − 18)/15] × 10 = 28.',
    },
    {
      type:'choice', topic:'Cấp số nhân', max:0.5, key:1,
      prompt:'Một đội lưu bản sao 160 MB ở ngày 1. Dung lượng lưu riêng mỗi ngày tiếp theo bằng một nửa ngày trước. Tổng dung lượng của 4 ngày đầu là bao nhiêu?',
      options:['240 MB','300 MB','310 MB','320 MB'],
      hint:'Viết bốn số hạng. Ngày 1 đã là số hạng đầu.',
      explanation:'Bước 1. Từ ngày 1 đến ngày 4, các dung lượng là 160, 80, 40 và 20 MB.\nBước 2. Cộng bốn số hạng: 160 + 80 + 40 + 20 = 300 MB.\nCách khác. S₄ = 160 × [1 − (1/2)⁴]/(1 − 1/2) = 300 MB.',
    },
    {
      type:'boolean', topic:'Tối ưu trên miền hữu hạn', max:1, scale:[0,0.1,0.25,0.5,1],
      prompt:'Hiệu quả của một quy trình được mô hình hóa bởi H(x) = −x² + 8x − 7 với 1 ≤ x ≤ 6. Xét từng mệnh đề.',
      options:['H tăng trên [1; 4].','H đạt giá trị lớn nhất bằng 9.','H(6) < H(1).','Phương trình H(x) = 0 có đúng một nghiệm trong [1; 6].'],
      key:[true,true,false,true],
      hint:'Viết H(x) dưới dạng 9 − (x − 4)², rồi kiểm tra hai đầu mút và nghiệm.',
      explanation:'a) Đúng. H′(x) = 8 − 2x dương trên (1; 4), nên H tăng trên [1; 4].\nb) Đúng. H(x) = 9 − (x − 4)² ≤ 9, dấu bằng khi x = 4.\nc) Sai. H(6) = 5, còn H(1) = 0.\nd) Đúng. H(x) = 0 cho x = 1 hoặc x = 7. Chỉ x = 1 thuộc miền đã cho.',
    },
    {
      type:'boolean', topic:'Xác suất và phép thử độc lập', max:1, scale:[0,0.1,0.25,0.5,1],
      prompt:'Hai cảm biến hoạt động độc lập. Xác suất A báo động đúng là 0,8 và xác suất B báo động đúng là 0,9. Xét từng mệnh đề.',
      options:['Xác suất cả hai báo đúng là 0,72.','Xác suất cả hai đều không báo đúng là 0,02.','Xác suất đúng một cảm biến báo đúng là 0,30.','Xác suất có ít nhất một cảm biến báo đúng là 0,98.'],
      key:[true,true,false,true],
      hint:'Tính các xác suất bằng quy tắc nhân và dùng biến cố đối cho ít nhất một.',
      explanation:'a) Đúng. Hai biến cố độc lập nên 0,8 × 0,9 = 0,72.\nb) Đúng. Hai biến cố đối cũng độc lập, nên 0,2 × 0,1 = 0,02.\nc) Sai. Hai trường hợp loại trừ nhau cho 0,8 × 0,1 + 0,2 × 0,9 = 0,26.\nd) Đúng. Biến cố đối của ít nhất một là cả hai đều không báo đúng, nên 1 − 0,02 = 0,98.',
    },
    {
      type:'number', topic:'Khoảng cách tới mặt phẳng', max:1.5, key:3,
      prompt:'Cảm biến đặt tại M(3; 2; 1). Một mặt chắn có phương trình 2x + 2y + z − 2 = 0. Tính khoảng cách từ M đến mặt chắn.',
      hint:'Chia trị tuyệt đối của biểu thức mặt phẳng tại M cho độ dài vectơ pháp tuyến.',
      explanation:'Bước 1. Thay M vào vế trái, được 2 × 3 + 2 × 2 + 1 − 2 = 9.\nBước 2. Vectơ pháp tuyến (2; 2; 1) có độ dài √(4 + 4 + 1) = 3.\nKết quả. Khoảng cách là |9|/3 = 3.',
    },
    {
      type:'number', topic:'Phương trình mũ', max:1.5, key:6,
      prompt:'Một hệ thống lưu 500 bản ghi lúc bắt đầu. Số bản ghi tăng theo mô hình N(t) = 500 × 2^(t/3), trong đó t tính bằng giờ. Sau bao nhiêu giờ hệ thống đạt 2.000 bản ghi?',
      hint:'Chia hai vế cho 500 rồi viết tỉ số thành lũy thừa cơ số 2.',
      explanation:'Bước 1. Giải 500 × 2^(t/3) = 2.000, suy ra 2^(t/3) = 4.\nBước 2. Vì 4 = 2² và hàm mũ cơ số 2 là đơn ánh, t/3 = 2.\nKết quả. t = 6 giờ. Thay lại nhận N(6) = 500 × 4 = 2.000.',
    },
    {
      type:'number', topic:'Diện tích bằng tích phân', max:2, key:9,
      prompt:'Một thiết kế có miền phẳng giới hạn bởi y = 4 − x, y = x + 2 và đường thẳng x = 4. Tính diện tích miền đó.',
      hint:'Tìm giao điểm của hai đồ thị. So sánh đường trên và đường dưới từ giao điểm tới x = 4.',
      explanation:'Bước 1. Giải 4 − x = x + 2 được x = 1.\nBước 2. Trên [1; 4], hiệu đường trên và đường dưới là (x + 2) − (4 − x) = 2x − 2 ≥ 0.\nBước 3. Diện tích là [x² − 2x] từ 1 đến 4, bằng (16 − 8) − (1 − 2) = 9.',
    },
  ],
};

export const practices = [practice, functionsPractice, mixedPractice];
export function findPractice(id) {
  return id == null ? practice : practices.find(item => item.id === id);
}
