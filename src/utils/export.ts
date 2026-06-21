export const exportToCSV = (data: Record<string, any>[], filename: string): void => {
  if (!data || data.length === 0) {
    alert('没有数据可导出');
    return;
  }

  const headers = Object.keys(data[0]);
  const headerRow = headers.join(',');
  const rows = data.map(row =>
    headers.map(header => {
      const value = row[header];
      if (typeof value === 'string' && value.includes(',')) {
        return `"${value}"`;
      }
      return `"${value ?? ''}"`;
    }).join(',')
  );

  const csvContent = [headerRow, ...rows].join('\n');
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const formatAttendanceStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    present: '出勤',
    absent: '缺勤',
    leave: '请假',
  };
  return statusMap[status] || status;
};

export const formatLeaveStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    pending: '待审批',
    approved: '已批准',
    rejected: '已拒绝',
  };
  return statusMap[status] || status;
};
