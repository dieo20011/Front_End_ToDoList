export interface HolidayDto {
  id: number;
  name: string;
  fromDate: string;
  toDate: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  isAnnualHoliday: boolean;
  isRecurring: boolean;
}

export interface HolidayPageDto {
  items: HolidayDto[];
  totalRecord: number;
}

export interface SaveHolidayDto {
  id?: number;
  name: string;
  fromDate: string;
  toDate: string;
  isAnnualHoliday: boolean;
  isRecurring: boolean;
  description: string;
}

export interface HolidayQueryDto {
  pageIndex: number;
  pageSize: number;
  keyword: string;
}
