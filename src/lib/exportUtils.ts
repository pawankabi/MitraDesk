import { getRetailerAltContacts } from './validation';
import type { Retailer } from '../types';

function escapeCsvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

/**
 * Downloads retailers as a UTF-8 BOM CSV file so Hindi/Devanagari
 * opens cleanly in Microsoft Excel and Google Sheets.
 */
export function exportRetailersToCsv(retailers: Retailer[]): void {
  const headers = [
    'Company',
    'Location',
    'Full Address',
    'Name',
    'Shop Name',
    'Retailer ID',
    'Mobile',
    'Alternate Numbers',
    'Business Services',
    'Status',
    'Details',
  ];

  const rows = retailers.map((r) => {
    const alts = getRetailerAltContacts(r)
      .map((c) => (c.label ? `${c.phone} (${c.label})` : c.phone))
      .join(' | ');
    return [
      r.company,
      r.location,
      r.address || '',
      r.name,
      r.shopName,
      r.retailerId,
      r.mobile,
      alts,
      r.businessType,
      r.status,
      r.details,
    ];
  });

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell ?? '')).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `MitraDesk_Retailers_${new Date().toISOString().slice(0, 10)}.csv`);
}

function escapeVcf(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Generates a standard vCard (.vcf) pack including all alternate numbers,
 * shop name, location, full address, and company.
 */
export function exportRetailersToVcf(retailers: Retailer[]): void {
  const cards = retailers.map((r) => {
    const labelParts = [r.name];
    if (r.shopName) labelParts.push(r.shopName);
    const fn = `${labelParts.join(' - ')} (${r.location} | ${r.company})`;
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${escapeVcf(fn)}`,
      `N:${escapeVcf(r.name)};;;;`,
      `ORG:${escapeVcf(r.company)}${r.shopName ? ';' + escapeVcf(r.shopName) : ''}`,
      `TEL;TYPE=CELL:+91${r.mobile.slice(-10)}`,
    ];

    const alts = getRetailerAltContacts(r);
    for (const alt of alts) {
      lines.push(`TEL;TYPE=WORK:+91${alt.phone.slice(-10)}`);
    }

    if (r.address) {
      lines.push(`ADR;TYPE=WORK:;;${escapeVcf(r.address)};${escapeVcf(r.location)};;;India`);
    }

    const noteParts = [
      `Company: ${r.company}`,
      `Location: ${r.location}`,
      r.address ? `Address: ${r.address}` : '',
      r.retailerId ? `Retailer ID: ${r.retailerId}` : '',
      alts.some((a) => a.label)
        ? `Alt: ${alts.map((a) => (a.label ? `${a.label}:${a.phone}` : a.phone)).join(', ')}`
        : '',
      r.businessType ? `Business: ${r.businessType}` : '',
      r.details ? `Notes: ${r.details}` : '',
    ].filter(Boolean);
    lines.push(`NOTE:${escapeVcf(noteParts.join(' | '))}`);
    lines.push('END:VCARD');
    return lines.join('\r\n');
  });

  const blob = new Blob([cards.join('\r\n')], { type: 'text/vcard;charset=utf-8;' });
  triggerDownload(blob, `MitraDesk_Contacts_${new Date().toISOString().slice(0, 10)}.vcf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
