import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, BookOpen, TrendingUp, CheckCircle2, Camera, LogOut } from 'lucide-react';
import { StudentList } from './StudentList';
import { AttendanceMarking } from './AttendanceMarking';
import { AttendanceStats } from './AttendanceStats';
import { FaceAttendanceMarking } from './FaceAttendanceMarking';
import { useStudents } from '@/hooks/useStudents';
import { useSubjects } from '@/hooks/useSubjects';
import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/hooks/useAuth';

const AttendanceSystem = () => {
  const { students, loading: studentsLoading } = useStudents();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { attendance, getAttendanceStats } = useAttendance();
  const { signOut, user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'students' | 'attendance' | 'face-attendance' | 'stats'>('overview');

  const totalStudents = students.length;
  const totalSubjects = subjects.length;
  
  // Calculate average attendance
  const avgAttendance = students.length > 0
    ? Math.round(
        students.reduce((acc, student) => {
          const studentSubjects = student.subjects || [];
          if (studentSubjects.length === 0) return acc;
          
          const studentAvg = studentSubjects.reduce((sum, subject) => {
            const stats = getAttendanceStats(student.id, subject.id);
            return sum + stats.percentage;
          }, 0) / studentSubjects.length;
          
          return acc + studentAvg;
        }, 0) / students.length
      )
    : 0;

  if (studentsLoading || subjectsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading attendance system...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex-1" />
            <div className="flex-1 text-center">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                Academic Attendance System
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mt-2">
                Comprehensive student attendance tracking with face recognition
              </p>
            </div>
            <div className="flex-1 flex justify-end items-start">
              <Button variant="outline" onClick={signOut} className="flex items-center gap-2">
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap justify-center gap-2">
          {[
            { key: 'overview', label: 'Overview', icon: TrendingUp },
            { key: 'students', label: 'Students', icon: Users },
            { key: 'attendance', label: 'Manual Attendance', icon: CheckCircle2 },
            { key: 'face-attendance', label: 'Face Attendance', icon: Camera },
            { key: 'stats', label: 'Statistics', icon: BookOpen }
          ].map(({ key, label, icon: Icon }) => (
            <Button
              key={key}
              variant={activeTab === key ? 'default' : 'outline'}
              onClick={() => setActiveTab(key as any)}
              className="flex items-center gap-2"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                  <Users className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{totalStudents}</div>
                  <p className="text-xs text-muted-foreground">Registered students</p>
                </CardContent>
              </Card>

              <Card className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
                  <BookOpen className="h-4 w-4 text-accent" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-accent">{totalSubjects}</div>
                  <p className="text-xs text-muted-foreground">Active subjects</p>
                </CardContent>
              </Card>

              <Card className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Attendance</CardTitle>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{avgAttendance}%</div>
                  <p className="text-xs text-muted-foreground">Overall performance</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Student Overview
                </CardTitle>
                <CardDescription>
                  Quick view of all registered students and their subjects
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {students.length === 0 ? (
                  <div className="text-center p-8 text-muted-foreground">
                    No students registered yet. Go to the Students tab to add students.
                  </div>
                ) : (
                  students.map((student) => (
                    <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="space-y-1">
                        <h4 className="font-semibold">{student.name}</h4>
                        <p className="text-sm text-muted-foreground">ID: {student.student_id}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(student.subjects || []).map((subject) => (
                          <Badge key={subject.id} variant="secondary" className="text-xs">
                            {subject.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && <StudentList />}

        {/* Manual Attendance Tab */}
        {activeTab === 'attendance' && <AttendanceMarking />}

        {/* Face Attendance Tab */}
        {activeTab === 'face-attendance' && <FaceAttendanceMarking />}

        {/* Statistics Tab */}
        {activeTab === 'stats' && <AttendanceStats />}
      </div>
    </div>
  );
};

export default AttendanceSystem;
