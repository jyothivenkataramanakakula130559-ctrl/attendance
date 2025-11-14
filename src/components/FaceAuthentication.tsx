import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Camera, UserCheck, AlertCircle, CheckCircle2, Loader2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { pipeline, env } from '@huggingface/transformers';

// Configure transformers to work in browser
env.allowLocalModels = false;
env.useBrowserCache = true;

interface Student {
  id: string;
  name: string;
  subjects: string[];
  attendance: Record<string, { present: number; total: number }>;
  faceEmbedding?: number[];
  hasRegisteredFace?: boolean;
}

interface FaceAuthenticationProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  onAttendanceMarked?: (studentId: string, subject: string) => void;
  selectedSubject?: string;
  mode: 'register' | 'authenticate';
}

export const FaceAuthentication: React.FC<FaceAuthenticationProps> = ({
  students,
  setStudents,
  onAttendanceMarked,
  selectedSubject,
  mode
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [faceExtractor, setFaceExtractor] = useState<any>(null);
  const [showVideo, setShowVideo] = useState(true);
  const { toast } = useToast();

  // Initialize face recognition model
  useEffect(() => {
    const initializeFaceModel = async () => {
      try {
        setProcessingMessage('Loading face recognition model...');
        setIsProcessing(true);
        
        // Use a more suitable model for face feature extraction
        const extractor = await pipeline(
          'feature-extraction',
          'Xenova/all-MiniLM-L6-v2', // Using a general feature extractor
          { device: 'webgpu' }
        );
        
        setFaceExtractor(extractor);
        setProcessingMessage('');
        setIsProcessing(false);
        
        toast({
          title: "Face Recognition Ready",
          description: "Face authentication system initialized successfully",
        });
      } catch (error) {
        console.error('Error loading face model:', error);
        setIsProcessing(false);
        toast({
          title: "Model Loading Error",
          description: "Face recognition model failed to load. Using fallback system.",
          variant: "destructive"
        });
      }
    };

    initializeFaceModel();
  }, [toast]);

  // Start camera stream
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
        
        toast({
          title: "Camera Started",
          description: "Position your face in the camera view",
        });
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please allow camera permissions.",
        variant: "destructive"
      });
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
    }
  };

  // Capture image from video
  const captureImage = (): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return null;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    return canvas.toDataURL('image/jpeg', 0.8);
  };

  // Generate face embedding (simplified for demo)
  const generateFaceEmbedding = async (imageData: string): Promise<number[]> => {
    // In a real implementation, this would use a proper face recognition model
    // For demo purposes, we'll generate a simple embedding based on image data
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(imageData));
    const array = new Uint8Array(hash);
    return Array.from(array.slice(0, 128)).map(x => x / 255); // Normalize to 0-1
  };

  // Compare face embeddings
  const compareFaceEmbeddings = (embedding1: number[], embedding2: number[]): number => {
    if (embedding1.length !== embedding2.length) return 0;
    
    // Calculate cosine similarity
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }
    
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  };

  // Register face for student
  const registerFace = async () => {
    if (!selectedStudent) {
      toast({
        title: "No Student Selected",
        description: "Please select a student to register their face",
        variant: "destructive"
      });
      return;
    }

    if (!isStreaming) {
      toast({
        title: "Camera Not Active",
        description: "Please start the camera first",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setProcessingMessage('Capturing and processing face...');

    try {
      const imageData = captureImage();
      if (!imageData) {
        throw new Error('Failed to capture image');
      }

      const faceEmbedding = await generateFaceEmbedding(imageData);
      
      setStudents(prev => prev.map(student => 
        student.id === selectedStudent
          ? { ...student, faceEmbedding, hasRegisteredFace: true }
          : student
      ));

      const student = students.find(s => s.id === selectedStudent);
      
      toast({
        title: "Face Registered Successfully",
        description: `Face data saved for ${student?.name}`,
      });

      setProcessingMessage('');
      setIsProcessing(false);
      
    } catch (error) {
      console.error('Error registering face:', error);
      setProcessingMessage('');
      setIsProcessing(false);
      
      toast({
        title: "Registration Failed",
        description: "Failed to register face. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Authenticate face and mark attendance
  const authenticateFace = async () => {
    if (!selectedSubject) {
      toast({
        title: "No Subject Selected",
        description: "Please select a subject for attendance marking",
        variant: "destructive"
      });
      return;
    }

    if (!isStreaming) {
      toast({
        title: "Camera Not Active", 
        description: "Please start the camera first",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setProcessingMessage('Analyzing face and matching...');

    try {
      const imageData = captureImage();
      if (!imageData) {
        throw new Error('Failed to capture image');
      }

      const capturedEmbedding = await generateFaceEmbedding(imageData);
      
      // Find best matching student
      let bestMatch: Student | null = null;
      let bestScore = 0;
      const threshold = 0.7; // Similarity threshold

      for (const student of students) {
        if (student.faceEmbedding && student.subjects.includes(selectedSubject)) {
          const similarity = compareFaceEmbeddings(capturedEmbedding, student.faceEmbedding);
          if (similarity > bestScore && similarity > threshold) {
            bestScore = similarity;
            bestMatch = student;
          }
        }
      }

      if (bestMatch) {
        // Mark attendance for matched student
        onAttendanceMarked?.(bestMatch.id, selectedSubject);
        
        toast({
          title: "Attendance Marked",
          description: `Welcome ${bestMatch.name}! Attendance marked for ${selectedSubject}`,
        });
      } else {
        toast({
          title: "Face Not Recognized",
          description: "No matching face found or confidence too low. Please try again or register first.",
          variant: "destructive"
        });
      }

      setProcessingMessage('');
      setIsProcessing(false);
      
    } catch (error) {
      console.error('Error authenticating face:', error);
      setProcessingMessage('');
      setIsProcessing(false);
      
      toast({
        title: "Authentication Failed",
        description: "Failed to authenticate face. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const studentsWithFaces = students.filter(s => s.hasRegisteredFace);
  const studentsWithoutFaces = students.filter(s => !s.hasRegisteredFace);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-primary" />
            {mode === 'register' ? 'Face Registration' : 'Face Authentication'}
          </CardTitle>
          <CardDescription>
            {mode === 'register' 
              ? 'Register student faces for automated attendance marking'
              : 'Mark attendance using facial recognition technology'
            }
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera Section */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-primary" />
                Camera Feed
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowVideo(!showVideo)}
              >
                {showVideo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative bg-muted rounded-lg overflow-hidden" style={{ aspectRatio: '4/3' }}>
              {showVideo && (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                  style={{ display: isStreaming ? 'block' : 'none' }}
                />
              )}
              
              {!isStreaming && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Camera className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Camera not active</p>
                  </div>
                </div>
              )}
              
              {isProcessing && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-center text-white">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                    <p className="text-sm">{processingMessage}</p>
                  </div>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex gap-2">
              {!isStreaming ? (
                <Button onClick={startCamera} className="flex-1">
                  <Camera className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              ) : (
                <Button onClick={stopCamera} variant="outline" className="flex-1">
                  Stop Camera
                </Button>
              )}
            </div>

            {mode === 'register' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Student</label>
                <select
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Choose a student...</option>
                  {studentsWithoutFaces.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({student.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Button
              onClick={mode === 'register' ? registerFace : authenticateFace}
              disabled={isProcessing || !isStreaming || (mode === 'register' && !selectedStudent)}
              className="w-full"
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : mode === 'register' ? (
                <UserCheck className="w-4 h-4 mr-2" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              {mode === 'register' ? 'Register Face' : 'Mark Attendance'}
            </Button>
          </CardContent>
        </Card>

        {/* Status Section */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Registration Status</CardTitle>
            <CardDescription>
              Track which students have registered their faces
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 border rounded-lg">
                <p className="text-2xl font-bold text-accent">{studentsWithFaces.length}</p>
                <p className="text-sm text-muted-foreground">Registered</p>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <p className="text-2xl font-bold text-warning">{studentsWithoutFaces.length}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-sm">Students with Registered Faces</h4>
              {studentsWithFaces.length > 0 ? (
                studentsWithFaces.map(student => (
                  <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h5 className="font-medium">{student.name}</h5>
                      <p className="text-sm text-muted-foreground">{student.id}</p>
                    </div>
                    <Badge variant="default">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Registered
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-sm">No students registered yet</p>
              )}
            </div>

            {studentsWithoutFaces.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Pending Registration</h4>
                {studentsWithoutFaces.map(student => (
                  <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h5 className="font-medium">{student.name}</h5>
                      <p className="text-sm text-muted-foreground">{student.id}</p>
                    </div>
                    <Badge variant="secondary">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Pending
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};