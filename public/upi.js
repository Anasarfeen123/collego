import { UPI_ID, UPI_NAME } from './config.js';
/** What a UPI app opens. upi.svg is this same link as a QR code: run tools/build_upi.py whenever the ID or name changes. */
export const upiLink = UPI_ID ? `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME || 'Collego', cu: 'INR', tn: 'Collego' })}`.replace(/\+/g, '%20') : '';
