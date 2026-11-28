import React from 'react';
import './StaticPages.css';

export default function About() {
  return (
    <div className="static-page-container">
      <div className="static-content-card article-section">
        <div className="static-page-header">
          <h1>Về Chúng Tôi - GoCheap™</h1>
          <p>Giải pháp đặt phòng khách sạn, căn hộ và resort nghỉ dưỡng tiện lợi, tiết kiệm.</p>
        </div>

        <h3>Sứ mệnh của GoCheap</h3>
        <p>
          GoCheap được xây dựng với mục tiêu mang đến cho người dùng một nền tảng đặt chỗ lưu trú
          thông minh, minh bạch về giá cả và chất lượng dịch vụ trên khắp các tỉnh thành Việt Nam.
        </p>

        <h3>Hệ thống lưu trú đa dạng</h3>
        <p>
          Từ khách sạn sang trọng, căn hộ tiện nghi đến các khu biệt thự và resort chuẩn 4 - 5 sao
          tại Cần Thơ, TP. Hồ Chí Minh, Vũng Tàu, Đà Nẵng, Đà Lạt, Hà Nội... GoCheap đáp ứng mọi
          nhu cầu nghỉ dưỡng từ du lịch gia đình đến công tác.
        </p>

        <h3>Cam kết chất lượng</h3>
        <p>
          Chúng tôi không ngừng nâng cao trải nghiệm người dùng với tính năng lọc thông minh, bản
          đồ định vị chính xác và dịch vụ chăm sóc khách hàng tận tâm 24/7.
        </p>
      </div>
    </div>
  );
}
