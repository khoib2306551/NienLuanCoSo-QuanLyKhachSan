import React from 'react';
import './StaticPages.css';

export default function TermsOfService() {
  return (
    <div className="static-page-container">
      <div className="static-content-card article-section">
        <div className="static-page-header">
          <h1>Điều Khoản Dịch Vụ GoCheap</h1>
          <p>Quy chế hoạt động và chính sách sử dụng nền tảng đặt phòng trực tuyến GoCheap.</p>
        </div>

        <h3>1. Chấp thuận điều khoản</h3>
        <p>
          Khi truy cập hoặc sử dụng bất kỳ dịch vụ nào trên GoCheap, bạn đồng ý tuân thủ toàn bộ
          các điều khoản, điều kiện và quy định tại văn bản này.
        </p>

        <h3>2. Quy định về giá và thanh toán</h3>
        <p>
          Mọi mức giá niêm yết trên website được hiển thị bằng Việt Nam Đồng (VND), đã bao gồm thuế
          VAT và các khoản phí dịch vụ quy định trừ khi có chú thích riêng.
        </p>

        <h3>3. Chính sách hủy phòng và hoàn tiền</h3>
        <p>
          Khách hàng có thể hủy hoặc chỉnh sửa đặt phòng tuân theo chính sách cụ thể của từng khách
          sạn. Tiền hoàn (nếu có) sẽ được chuyển về tài khoản ban đầu trong vòng 3 - 5 ngày làm
          việc.
        </p>

        <h3>4. Bảo mật thông tin cá nhân</h3>
        <p>
          GoCheap cam kết bảo mật tuyệt đối dữ liệu người dùng, thông tin liên lạc và lịch sử thanh
          toán, không cung cấp cho bên thứ ba khi chưa có sự đồng thuận của khách hàng.
        </p>
      </div>
    </div>
  );
}
