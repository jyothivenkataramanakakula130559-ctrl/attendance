import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { UserPlus, Search, User, BookOpen, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useStudents } from '@/hooks/useStudents';
import { useSubjects } from '@/hooks/useSubjects';
import { useAttendance } from '@/hooks/useAttendance';

export const StudentList = () => {
  const { students, refetch } = useStudents();
  const { subjects } = useSubjects();
  const { getAttendanceStats } = useAttendance();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({
    name: '',
    email: '',
    subjects: [] as string[]
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.student_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const generateStudentId = () => {
    const existingIds = students.map(s => {
      const match = s.student_id.match(/ST(\d+)/);
      return match ? parseInt(match[1]) : 0;
    });
    const nextId = Math.max(0, ...existingIds) + 1;
    return `ST${nextId.toString().padStart(3, '0')}`;
  };

  const handleAddStudent = async () => {
    if (!newStudent.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a student name",
        variant: "destructive"
      });
      return;
    }

    if (newStudent.subjects.length === 0) {
      toast({
        title: "Error", 
        description: "Please select at least one subject",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      const studentId = generateStudentId();
      
      // Insert student
      const { data: studentData, error: studentError } = await supabase
        .from('students')
        .insert({
          student_id: studentId,
          name: newStudent.name.trim(),
          email: newStudent.email.trim() || null,
        })
        .select()
        .single();

      if (studentError) throw studentError;

      // Insert subject enrollments
      const enrollments = newStudent.subjects.map(subjectId => ({
        student_id: studentData.id,
        subject_id: subjectId,
      }));

      const { error: enrollmentError } = await supabase
        .from('student_subjects')
        .insert(enrollments);

      if (enrollmentError) throw enrollmentError;

      toast({
        title: "Success",
        description: `Student ${newStudent.name} (${studentId}) added successfully`,
      });

      setNewStudent({ name: '', email: '', subjects: [] });
      setIsAddDialogOpen(false);
      refetch();
    } catch (error: any) {
      toast({
        title: "Error adding student",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Are you sure you want to remove ${studentName}?`)) return;

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentId);

      if (error) throw error;

      toast({
        title: "Student Removed",
        description: `${studentName} has been removed from the system`,
      });

      refetch();
    } catch (error: any) {
      toast({
        title: "Error removing student",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getOverallAttendance = (studentId: string, studentSubjects: any[]) => {
    if (studentSubjects.length === 0) return 0;
    
    const total = studentSubjects.reduce((sum, subject) => {
      const stats = getAttendanceStats(studentId, subject.id);
      return sum + stats.percentage;
    }, 0);
    
    return Math.round(total / studentSubjects.length);
  };

  const getAttendanceBadgeVariant = (percentage: number) => {
    if (percentage >= 85) return 'default';
    if (percentage >= 75) return 'secondary';
    return 'destructive';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-card">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Student Management
              </CardTitle>
              <CardDescription>
                Manage student registrations and subject enrollments
              </CardDescription>
            </div>
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  Add Student
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Student</DialogTitle>
                  <DialogDescription>
                    Enter student details and select subjects
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Student Name</Label>
                    <Input
                      id="name"
                      value={newStudent.name}
                      onChange={(e) => setNewStudent(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter full name"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email (optional)</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newStudent.email}
                      onChange={(e) => setNewStudent(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="Enter email address"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Select Subjects</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {subjects.map(subject => (
                        <div key={subject.id} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={subject.id}
                            checked={newStudent.subjects.includes(subject.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setNewStudent(prev => ({ 
                                  ...prev, 
                                  subjects: [...prev.subjects, subject.id] 
                                }));
                              } else {
                                setNewStudent(prev => ({ 
                                  ...prev, 
                                  subjects: prev.subjects.filter(s => s !== subject.id) 
                                }));
                              }
                            }}
                            className="rounded border-input"
                          />
                          <Label htmlFor={subject.id} className="text-sm">
                            {subject.name}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddStudent} disabled={isLoading}>
                    {isLoading ? 'Adding...' : 'Add Student'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Search */}
      <Card className="shadow-card">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search students by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Student List */}
      <div className="grid gap-4">
        {filteredStudents.map((student) => {
          const studentSubjects = student.subjects || [];
          const attendancePercentage = getOverallAttendance(student.id, studentSubjects);
          
          return (
            <Card key={student.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">{student.name}</h3>
                        <p className="text-sm text-muted-foreground">Student ID: {student.student_id}</p>
                        {student.email && (
                          <p className="text-sm text-muted-foreground">{student.email}</p>
                        )}
                      </div>
                      <Badge 
                        variant={getAttendanceBadgeVariant(attendancePercentage)}
                        className="ml-4"
                      >
                        {attendancePercentage}% Attendance
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Enrolled Subjects:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {studentSubjects.length === 0 ? (
                          <span className="text-sm text-muted-foreground">No subjects enrolled</span>
                        ) : (
                          studentSubjects.map((subject) => {
                            const stats = getAttendanceStats(student.id, subject.id);
                            return (
                              <Badge key={subject.id} variant="outline" className="text-xs">
                                {subject.name} ({stats.percentage}%)
                              </Badge>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemoveStudent(student.id, student.name)}
                    className="text-destructive hover:text-destructive-foreground hover:bg-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        
        {filteredStudents.length === 0 && (
          <Card className="shadow-card">
            <CardContent className="p-8 text-center">
              <User className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No students found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? 'No students match your search criteria' : 'Get started by adding your first student'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setIsAddDialogOpen(true)}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add First Student
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
