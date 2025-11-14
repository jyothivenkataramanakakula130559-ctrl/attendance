import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Student {
  id: string;
  student_id: string;
  name: string;
  email: string | null;
  created_at: string;
  subjects?: Array<{ id: string; name: string; code: string }>;
  face_data?: {
    id: string;
    image_url: string | null;
    registered_at: string;
  } | null;
}

export function useStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          student_subjects!inner(
            subjects(id, name, code)
          ),
          face_data(id, image_url, registered_at)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data structure
      const transformedData = data?.map(student => ({
        ...student,
        subjects: student.student_subjects?.map((ss: any) => ss.subjects).filter(Boolean) || [],
        face_data: student.face_data?.[0] || null,
      })) || [];

      setStudents(transformedData);
    } catch (error: any) {
      toast({
        title: 'Error loading students',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();

    // Set up realtime subscription
    const channel = supabase
      .channel('students-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
        },
        () => {
          fetchStudents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { students, loading, refetch: fetchStudents };
}
