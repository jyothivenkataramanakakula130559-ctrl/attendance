import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AttendanceRecord {
  id: string;
  student_id: string;
  subject_id: string;
  date: string;
  status: 'present' | 'absent';
  method: 'manual' | 'face';
  marked_at: string;
}

export function useAttendance() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchAttendance = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*')
        .order('marked_at', { ascending: false });

      if (error) throw error;
      setAttendance((data || []) as AttendanceRecord[]);
    } catch (error: any) {
      toast({
        title: 'Error loading attendance',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async (
    studentId: string,
    subjectId: string,
    date: string,
    status: 'present' | 'absent',
    method: 'manual' | 'face' = 'manual'
  ) => {
    try {
      const { error } = await supabase
        .from('attendance_records')
        .upsert({
          student_id: studentId,
          subject_id: subjectId,
          date,
          status,
          method,
          marked_by: (await supabase.auth.getUser()).data.user?.id,
        }, {
          onConflict: 'student_id,subject_id,date'
        });

      if (error) throw error;

      await fetchAttendance();
      
      return { success: true };
    } catch (error: any) {
      toast({
        title: 'Error marking attendance',
        description: error.message,
        variant: 'destructive',
      });
      return { success: false, error: error.message };
    }
  };

  const getAttendanceStats = (studentId: string, subjectId: string) => {
    const records = attendance.filter(
      r => r.student_id === studentId && r.subject_id === subjectId
    );
    const present = records.filter(r => r.status === 'present').length;
    const total = records.length;
    return { present, total, percentage: total > 0 ? Math.round((present / total) * 100) : 0 };
  };

  useEffect(() => {
    fetchAttendance();

    // Set up realtime subscription
    const channel = supabase
      .channel('attendance-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance_records',
        },
        () => {
          fetchAttendance();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { attendance, loading, markAttendance, getAttendanceStats, refetch: fetchAttendance };
}
