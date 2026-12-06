# Quy Tắc Chấm Công & Tính TB ATC / Ngày (ATC / Công)

Tài liệu tổng hợp chính xác logic xử lý đang chạy trên Dashboard Team Coacher (tham chiếu từ `js/config.js`, `js/utils.js`, `js/tab_overview.js`, `js/tab_pivot.js`).

---

## 1. Dữ liệu đầu vào & Làm sạch bản ghi (`normalize`)

Nguồn dữ liệu: Sheet `baocaotong`.

1. **Điều kiện bản ghi hợp lệ (tính là `1 ATC`)**:
   - Bỏ qua dòng tiêu đề lặp (`Retailer ID === 'Retailer ID'`).
   - Có giá trị `Retailer ID` và `Người xử lý` hợp lệ (không rỗng, không chứa `#N/A`, không bắt đầu bằng `#`).
   - Có `Thời gian checkin` hợp lệ (tự động quy đổi múi giờ UTC sang GMT+7 nếu chuỗi kết thúc bằng `Z` hoặc `+00`).
   - Mỗi dòng thỏa mãn các điều kiện trên được đếm là **1 ATC**.

2. **Điều kiện Check-out hợp lệ (`valid = true`)**:
   Một bản ghi có check-out hợp lệ khi thỏa **đồng thời** 3 điều kiện:
   - Có giá trị `Thời gian checkout` hợp lệ.
   - Cùng ngày với lúc check-in (`checkout.date === checkin.date`).
   - Thời lượng hỗ trợ nằm trong khoảng cho phép:
     $$0 \le (\text{Checkout} - \text{Checkin}) \le 480\text{ phút (8 tiếng)}$$

   > **Lưu ý khi Check-out không hợp lệ** (bị trống, âm, khác ngày hoặc `> 480 phút`):
   > - Bản ghi đó **vẫn được đếm là 1 ATC**.
   > - Thời điểm check-out dùng để xét chấm công cuối ngày (`lastCo`) được gán tạm bằng chính giờ check-in (`co = ci`).
   > - Thời lượng của bản ghi đó **không** được cộng vào tổng giờ làm việc thực tế tại cửa hàng (`w`).

---

## 2. Các mốc thời gian chuẩn (`js/config.js`)

| Hằng số | Giờ chuẩn | Số phút trong ngày | Ý nghĩa |
| :--- | :---: | :---: | :--- |
| `SPLIT` | **12:30** | `750` | Mốc ranh giới hết ca sáng / vào giờ trưa |
| `AF_CI` | **13:00** | `780` | Mốc bắt đầu check-in ca chiều |
| `AF_CO` | **13:30** | `810` | Mốc check-out ca chiều |
| `MAXDUR` | **8 tiếng** | `480` | Thời lượng tối đa của 1 lần check-in → check-out hợp lệ |

---

## 3. Quy tắc chấm công theo ngày (`0.5` hoặc `1.0` công) (`buildDays`)

Hệ thống gom toàn bộ bản ghi ATC của **từng nhân sự trong từng ngày** `(SC | YYYY-MM-DD)` để tính công:

- Nếu trong ngày nhân sự có **ít nhất 1 lần check-in hợp lệ**, mức công tối thiểu là **`0.5` công**.
- Một ngày được chấm đủ **`1.0` công** khi thỏa **ĐỒNG THỜI** cả 2 điều kiện sau:
  1. **Có làm buổi sáng (`hasMorning`)**: Có ít nhất 1 bản ghi **check-in trước `12:30`** (`ci < 12:30`).
  2. **Và có làm buổi chiều**, thỏa **1 trong 2** điều kiện:
     - Có ít nhất 1 bản ghi **check-in từ `13:00` trở đi** (`ci >= 13:00`), **HOẶC**
     - Có thời điểm **check-out muộn nhất trong ngày từ `13:30` trở đi** (`lastCo >= 13:30`).

- Tất cả các trường hợp còn lại đều tính **`0.5` công**.

### Bảng phân loại mã ca trong ngày (`cs`)

| Mã ca | Điều kiện nhận diện | Số công |
| :---: | :--- | :---: |
| **A** | Check-in sáng (`< 12:30`) **VÀ** có check-in chiều (`>= 13:00`) | **1.0** |
| **C** | Check-in sáng (`< 12:30`), không check-in chiều, **nhưng** check-out muộn nhất `>= 13:30` | **1.0** |
| **B** | Check-in sáng (`< 12:30`), có check-in trưa (`12:30` – `12:59`) và check-out muộn nhất `< 13:30` | **0.5** |
| **D** | Check-in sáng (`< 12:30`), không check-in trưa/chiều, check-out muộn nhất trong khoảng `12:30` – `13:29` | **0.5** |
| **E** | Chỉ check-in và check-out trước `12:30` | **0.5** |
| **F** | Không có check-in trước `12:30` (chỉ đi làm từ `12:30` / buổi chiều trở đi) | **0.5** |

---

## 4. Công thức tính TB ATC / Ngày & các chỉ số liên quan (`agg`)

Trong một kỳ báo cáo bất kỳ (theo khoảng ngày `Từ ... đến ...`, team Coacher, nhân sự và trạng thái làm việc đang lọc):

### 4.1. TB ATC / ngày (ATC / công)
$$\text{TB ATC / ngày} = \frac{\text{Tổng số ATC trong kỳ}}{\text{Tổng số ngày công trong kỳ}}$$

- Áp dụng đồng nhất cho **Toàn bộ hệ thống**, **từng Team Coacher** và **từng Nhân sự SC** (cột `ATC / công` ở Tab Tổng quan và cột `TB ca/Ngày công` ở Tab `Chi tiết ATC/ngày`).
- Nếu `Tổng ngày công = 0` thì kết quả hiển thị `–`.

### 4.2. Tổng giờ làm thực tế & Giờ làm / công
- Các bản ghi hợp lệ (`valid = true`) trong cùng 1 ngày của 1 nhân sự được sắp xếp theo giờ check-in tăng dần và **gộp các khoảng thời gian chồng lấn** (*interval merge*) để không bị tính trùng giờ khi hỗ trợ nhiều ca gối đầu.
- $$\text{Giờ làm / công} = \frac{\text{Tổng phút làm thực tế} / 60}{\text{Tổng số ngày công}}$$
- $$\text{Phút / ATC} = \frac{\text{Tổng phút làm thực tế}}{\text{Số bản ghi có check-out hợp lệ}}$$

---

## 5. Ngưỡng mặc định trên Dashboard

- **Mục tiêu ATC / công**: **`6.0`** (ô `#fTarget` — đạt `>= mục tiêu` hiển thị xanh, chưa đạt hiển thị đỏ).
- **Ngưỡng xếp hạng tối thiểu**: **`5` ngày có mặt / kỳ** (ô `#fMin` — nhân sự có số ngày có mặt `< 5` vẫn xuất hiện ở bảng nhưng được làm mờ `opacity: 0.55` để tránh làm lệch bảng xếp hạng).
