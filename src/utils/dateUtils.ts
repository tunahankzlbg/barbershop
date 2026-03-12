export interface DateItem {
  id: string;
  day: string;
  date: string;
  fullDate: string;
}

const DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export const generateNextDays = (numDays: number = 7): DateItem[] => {
  const dates: DateItem[] = [];
  const today = new Date();

  for (let i = 0; i < numDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    
    // YYYY-MM-DD format
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const fullDate = `${yyyy}-${mm}-${dd}`;

    dates.push({
      id: i.toString(),
      day: DAYS_TR[d.getDay()],
      date: dd,
      fullDate,
    });
  }

  return dates;
};
