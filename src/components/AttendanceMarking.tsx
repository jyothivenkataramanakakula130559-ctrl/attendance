import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, XCircle, Calendar, BookOpen, Users, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useStudents } from '@/hooks/useStudents';
import { useSubjects } from '@/hooks/useSubjects';
import { useAttendance } from '@/hooks/useAttendance';

interface AttendanceRecord {
  studentId: string;
  status: 'present' | 'absent' | null;
}

export const AttendanceMarking = () => {
  const { students } = useStudents();
  const { subjects } = useSubjects();
  const { markAttendance, getAttendanceStats } = useAttendance();
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [attendanceDate, setAttendanceDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Get students enrolled in selected subject
  const getEnrolledStudents = () => {
    if (!selectedSubject) return [];
    
    return students.filter(student => 
      (student.subjects || []).some(s => s.id === selectedSubject)
    );
  };

  // Initialize attendance records when subject changes
  const handleSubjectChange = (subjectId: string) => {
    setSelectedSubject(subjectId);
    const enrolledStudents = students.filter(student =>
      (student.subjects || []).some(s => s.id === subjectId)
    );
    
    setAttendanceRecords(
      enrolledStudents.map(student => ({
        studentId: student.id,
        status: null
      }))
    );
  };

  // Mark individual attendance
  const markSingleAttendance = (studentId: string, status: 'present' | 'absent') => {
    setAttendanceRecords(prev => 
      prev.map(record => 
        record.studentId === studentId 
          ? { ...record, status }
          : record
      )
    );
  };

  // Mark all students with same status
  const markAllAttendance = (status: 'present' | 'absent') => {
    setAttendanceRecords(prev => 
      prev.map(record => ({ ...record, status }))
    );
  };

  // Save attendance records
  const saveAttendance = async () => {
    if (!selectedSubject) {
      toast({
        title: "Error",
        description: "Please select a subject first",
        variant: "destructive"
      });
      return;
    }

    const unmarkedStudents = attendanceRecords.filter(record => record.status === null);
    if (unmarkedStudents.length > 0) {
      toast({
        title: "Incomplete Attendance",
        description: `Please mark attendance for all ${unmarkedStudents.length} remaining students`,
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Save all attendance records
      for (const record of attendanceRecords) {
        if (record.status) {
          await markAttendance(
            record.studentId,
            selectedSubject,
            attendanceDate,
            record.status,
            'manual'
          );
        }
      }

      const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
      const totalCount = attendanceRecords.length;
      const selectedSubjectData = subjects.find(s => s.id === selectedSubject);

      toast({
        title: "Attendance Saved",
        description: `${presentCount}/${totalCount} students marked present for ${selectedSubjectData?.name}`,
      });

      // Reset for next session
      setAttendanceRecords(prev => prev.map(record => ({ ...record, status: null })));
    } catch (error: any) {
      toast({
        title: "Error saving attendance",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const enrolledStudents = getEnrolledStudents();
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const absentCount = attendanceRecords.filter(record => record.status === 'absent').length;
  const totalCount = attendanceRecords.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            Mark Attendance
          </CardTitle>
          <CardDescription>
            Select a subject and date to mark student attendance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Select value={selectedSubject} onValueChange={handleSubjectChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => {
                    const enrolledCount = students.filter(s => 
                      (s.subjects || []).some(sub => sub.id === subject.id)
                    ).length;
                    
                    return (
                      <SelectItem key={subject.id} value={subject.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{subject.name}</span>
                          <Badge variant="secondary" className="ml-2">
                            {enrolledCount} students
                          </Badge>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Date</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              />
            </div>
          </div>

          {selectedSubject && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllAttendance('present')}
                className="text-accent hover:bg-accent hover:text-accent-foreground"
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Mark All Present
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllAttendance('absent')}
                className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
              >
                <XCircle className="w-4 h-4 mr-1" />
                Mark All Absent
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attendance Statistics */}
      {selectedSubject && totalCount > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Students</p>
                  <p className="text-2xl font-bold">{totalCount}</p>
                </div>
                <Users className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Present</p>
                  <p className="text-2xl font-bold text-accent">{presentCount}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Absent</p>
                  <p className="text-2xl font-bold text-destructive">{absentCount}</p>
                </div>
                <XCircle className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Percentage</p>
                  <p className="text-2xl font-bold text-primary">
                    {totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0}%
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Student Attendance List */}
      {selectedSubject ? (
        enrolledStudents.length > 0 ? (
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                {subjects.find(s => s.id === selectedSubject)?.name} - Students
              </CardTitle>
              <CardDescription>
                Mark attendance for each student enrolled in this subject
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {enrolledStudents.map((student) => {
                const record = attendanceRecords.find(r => r.studentId === student.id);
                const stats = getAttendanceStats(student.id, selectedSubject);

                return (
                  <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h4 className="font-medium">{student.name}</h4>
                          <p className="text-sm text-muted-foreground">ID: {student.student_id}</p>
                        </div>
                        <Badge variant={stats.percentage >= 75 ? 'default' : 'secondary'}>
                          Current: {stats.percentage}%
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant={record?.status === 'present' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => markSingleAttendance(student.id, 'present')}
                        className={record?.status === 'present' ? 'bg-accent hover:bg-accent/90' : 'hover:bg-accent hover:text-accent-foreground'}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Present
                      </Button>
                      <Button
                        variant={record?.status === 'absent' ? 'destructive' : 'outline'}
                        size="sm"
                        onClick={() => markSingleAttendance(student.id, 'absent')}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Absent
                      </Button>
                    </div>
                  </div>
                );
              })}
              
              {totalCount > 0 && (
                <div className="pt-4 border-t">
                  <Button 
                    onClick={saveAttendance}
                    className="w-full"
                    disabled={attendanceRecords.some(record => record.status === null) || isSubmitting}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSubmitting ? 'Saving...' : `Save Attendance (${presentCount}/${totalCount} marked)`}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-card">
            <CardContent className="p-8 text-center">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Students Enrolled</h3>
              <p className="text-muted-foreground">
                No students are currently enrolled in this subject
              </p>
            </CardContent>
          </Card>
        )
      ) : (
        <Card className="shadow-card">
          <CardContent className="p-8 text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Subject</h3>
            <p className="text-muted-foreground">
              Choose a subject from the dropdown above to start marking attendance
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
