import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, Users, BookOpen, Award, AlertTriangle } from 'lucide-react';

interface Student {
  id: string;
  name: string;
  subjects: string[];
  attendance: Record<string, { present: number; total: number }>;
}

interface Subject {
  id: string;
  name: string;
  students: string[];
}

interface AttendanceStatsProps {
  students: Student[];
  subjects: Subject[];
}

export const AttendanceStats: React.FC<AttendanceStatsProps> = ({ students, subjects }) => {
  const [selectedView, setSelectedView] = useState<'overview' | 'subject' | 'student'>('overview');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedStudent, setSelectedStudent] = useState<string>('');

  // Calculate overall statistics
  const getOverallStats = () => {
    let totalClasses = 0;
    let totalPresent = 0;
    const subjectStats: Record<string, { present: number; total: number; students: number }> = {};

    students.forEach(student => {
      Object.entries(student.attendance).forEach(([subject, attendance]) => {
        totalClasses += attendance.total;
        totalPresent += attendance.present;

        if (!subjectStats[subject]) {
          subjectStats[subject] = { present: 0, total: 0, students: 0 };
        }
        subjectStats[subject].present += attendance.present;
        subjectStats[subject].total += attendance.total;
        subjectStats[subject].students += 1;
      });
    });

    return {
      overallPercentage: totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0,
      totalClasses,
      totalPresent,
      subjectStats
    };
  };

  // Get top and low performers
  const getPerformanceRanking = () => {
    const studentPerformance = students.map(student => {
      const attendanceEntries = Object.values(student.attendance);
      if (attendanceEntries.length === 0) return { ...student, percentage: 0 };

      const totalPresent = attendanceEntries.reduce((sum, att) => sum + att.present, 0);
      const totalClasses = attendanceEntries.reduce((sum, att) => sum + att.total, 0);
      const percentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;

      return { ...student, percentage };
    });

    const sorted = studentPerformance.sort((a, b) => b.percentage - a.percentage);
    return {
      topPerformers: sorted.slice(0, 3),
      lowPerformers: sorted.slice(-3).reverse(),
      allStudents: sorted
    };
  };

  // Get subject-wise statistics
  const getSubjectStats = (subjectName: string) => {
    const enrolledStudents = students.filter(s => s.subjects.includes(subjectName));
    const studentStats = enrolledStudents.map(student => {
      const attendance = student.attendance[subjectName] || { present: 0, total: 0 };
      const percentage = attendance.total > 0 ? Math.round((attendance.present / attendance.total) * 100) : 0;
      return { ...student, attendance, percentage };
    });

    const totalPresent = studentStats.reduce((sum, s) => sum + s.attendance.present, 0);
    const totalClasses = studentStats.reduce((sum, s) => sum + s.attendance.total, 0);
    const avgPercentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;

    return {
      enrolledStudents: studentStats,
      averagePercentage: avgPercentage,
      totalSessions: Math.max(...studentStats.map(s => s.attendance.total), 0)
    };
  };

  const overallStats = getOverallStats();
  const performanceRanking = getPerformanceRanking();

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
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Attendance Statistics
          </CardTitle>
          <CardDescription>
            Comprehensive analysis of student attendance data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'overview', label: 'Overview', icon: TrendingUp },
              { key: 'subject', label: 'By Subject', icon: BookOpen },
              { key: 'student', label: 'Individual Student', icon: Users }
            ].map(({ key, label, icon: Icon }) => (
              <Button
                key={key}
                variant={selectedView === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedView(key as any)}
                className="flex items-center gap-2"
              >
                <Icon className="w-4 h-4" />
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Overview Statistics */}
      {selectedView === 'overview' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Overall Attendance</p>
                    <p className="text-2xl font-bold text-primary">{overallStats.overallPercentage}%</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-primary" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Students</p>
                    <p className="text-2xl font-bold">{students.length}</p>
                  </div>
                  <Users className="w-8 h-8 text-accent" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Classes</p>
                    <p className="text-2xl font-bold">{overallStats.totalClasses}</p>
                  </div>
                  <BookOpen className="w-8 h-8 text-primary" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Present Sessions</p>
                    <p className="text-2xl font-bold text-accent">{overallStats.totalPresent}</p>
                  </div>
                  <Award className="w-8 h-8 text-accent" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Subject Performance */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Subject-wise Performance</CardTitle>
              <CardDescription>Average attendance percentage by subject</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(overallStats.subjectStats).map(([subject, stats]) => {
                const percentage = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
                return (
                  <div key={subject} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-5 h-5 text-primary" />
                      <div>
                        <h4 className="font-medium">{subject}</h4>
                        <p className="text-sm text-muted-foreground">
                          {stats.students} students • {stats.total} total sessions
                        </p>
                      </div>
                    </div>
                    <Badge variant={getAttendanceBadgeVariant(percentage)}>
                      {percentage}%
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Top and Low Performers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-accent" />
                  Top Performers
                </CardTitle>
                <CardDescription>Students with highest attendance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {performanceRanking.topPerformers.map((student, index) => (
                  <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <h4 className="font-medium">{student.name}</h4>
                        <p className="text-sm text-muted-foreground">{student.id}</p>
                      </div>
                    </div>
                    <Badge variant="default">{student.percentage}%</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning" />
                  Needs Attention
                </CardTitle>
                <CardDescription>Students with low attendance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {performanceRanking.lowPerformers.map((student, index) => (
                  <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-warning text-warning-foreground flex items-center justify-center text-sm font-bold">
                        {performanceRanking.allStudents.length - index}
                      </div>
                      <div>
                        <h4 className="font-medium">{student.name}</h4>
                        <p className="text-sm text-muted-foreground">{student.id}</p>
                      </div>
                    </div>
                    <Badge variant={getAttendanceBadgeVariant(student.percentage)}>
                      {student.percentage}%
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Subject View */}
      {selectedView === 'subject' && (
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Subject</label>
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a subject to analyze" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.name}>
                        {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {selectedSubject && (() => {
            const subjectStats = getSubjectStats(selectedSubject);
            return (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="shadow-card">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Average Attendance</p>
                          <p className="text-2xl font-bold text-primary">{subjectStats.averagePercentage}%</p>
                        </div>
                        <BookOpen className="w-8 h-8 text-primary" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-card">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Enrolled Students</p>
                          <p className="text-2xl font-bold">{subjectStats.enrolledStudents.length}</p>
                        </div>
                        <Users className="w-8 h-8 text-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-card">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Total Sessions</p>
                          <p className="text-2xl font-bold">{subjectStats.totalSessions}</p>
                        </div>
                        <Award className="w-8 h-8 text-primary" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle>Student Performance in {selectedSubject}</CardTitle>
                    <CardDescription>Individual attendance records for this subject</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {subjectStats.enrolledStudents
                      .sort((a, b) => b.percentage - a.percentage)
                      .map((student) => (
                        <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex-1">
                            <h4 className="font-medium">{student.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              ID: {student.id} • {student.attendance.present}/{student.attendance.total} sessions attended
                            </p>
                          </div>
                          <Badge variant={getAttendanceBadgeVariant(student.percentage)}>
                            {student.percentage}%
                          </Badge>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              </div>
            );
          })()}
        </div>
      )}

      {/* Individual Student View */}
      {selectedView === 'student' && (
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Student</label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a student to analyze" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.name} ({student.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {selectedStudent && (() => {
            const student = students.find(s => s.id === selectedStudent)!;
            const attendanceEntries = Object.entries(student.attendance);
            const totalPresent = attendanceEntries.reduce((sum, [, att]) => sum + att.present, 0);
            const totalClasses = attendanceEntries.reduce((sum, [, att]) => sum + att.total, 0);
            const overallPercentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;

            return (
              <div className="space-y-6">
                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle>{student.name}</CardTitle>
                    <CardDescription>Student ID: {student.id}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center p-4 border rounded-lg">
                        <p className="text-sm text-muted-foreground">Overall Attendance</p>
                        <p className="text-3xl font-bold text-primary">{overallPercentage}%</p>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Present</p>
                        <p className="text-3xl font-bold text-accent">{totalPresent}</p>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Classes</p>
                        <p className="text-3xl font-bold">{totalClasses}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle>Subject-wise Performance</CardTitle>
                    <CardDescription>Attendance breakdown by enrolled subjects</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {attendanceEntries.map(([subject, attendance]) => {
                      const percentage = attendance.total > 0 ? Math.round((attendance.present / attendance.total) * 100) : 0;
                      return (
                        <div key={subject} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <BookOpen className="w-5 h-5 text-primary" />
                            <div>
                              <h4 className="font-medium">{subject}</h4>
                              <p className="text-sm text-muted-foreground">
                                {attendance.present} present out of {attendance.total} classes
                              </p>
                            </div>
                          </div>
                          <Badge variant={getAttendanceBadgeVariant(percentage)}>
                            {percentage}%
                          </Badge>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};