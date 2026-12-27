import type { HolidayDto } from '../dto/holiday.dto';

export interface HolidayDialogData {
  userId: string;
  data?: HolidayDto;
}
