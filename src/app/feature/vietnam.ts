// Lịch tham khảo cho tuần làm việc thứ Hai đến thứ Sáu.
export function vietnam(year:number) {
  const dates:Record<string,string> = {
    '01-01':'Tết Dương lịch','04-30':'Ngày Thống nhất','05-01':'Quốc tế Lao động','09-02':'Quốc khánh'
  };
  if(year>=2026) dates['11-24']='Ngày Văn hóa Việt Nam';
  if(year===2026) Object.assign(dates,{
    '01-02':'Nghỉ hoán đổi Tết Dương lịch','04-26':'Giỗ Tổ Hùng Vương','04-27':'Nghỉ bù Giỗ Tổ',
    '08-31':'Nghỉ hoán đổi Quốc khánh','09-01':'Quốc khánh'
  });
  if(year===2027) Object.assign(dates,{'04-16':'Giỗ Tổ Hùng Vương','05-03':'Nghỉ bù 1/5','09-03':'Quốc khánh'});
  const tet = year===2026 ? [16,17,18,19,20] : year===2027 ? [4,5,6,7,8,9,10] : [];
  for(const day of tet) dates['02-'+String(day).padStart(2,'0')]='Tết Nguyên đán';
  return Object.keys(dates).sort().map(key=>({date:year+'-'+key,name:dates[key]}));
}
