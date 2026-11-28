import React from 'react';
import BookingVoucherModal from '../../components/common/BookingVoucherModal';

export default function BookingDetailModal({ booking, onClose }) {
  return <BookingVoucherModal booking={booking} isAdmin={true} onClose={onClose} />;
}