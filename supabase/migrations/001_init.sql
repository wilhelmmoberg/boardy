-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Board members (extends auth.users)
CREATE TABLE public.board_members (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ledamot',
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can read all members"
  ON public.board_members FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Board members can update their own profile"
  ON public.board_members FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Meetings (Styrelsemöten)
CREATE TABLE public.meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  meeting_number INTEGER,
  scheduled_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  location TEXT,
  chairperson_id UUID REFERENCES public.board_members(id),
  secretary_id UUID REFERENCES public.board_members(id),
  status TEXT NOT NULL DEFAULT 'scheduled',
  recording_url TEXT,
  transcript TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_by UUID REFERENCES public.board_members(id)
);

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can read all meetings"
  ON public.meetings FOR SELECT TO authenticated USING (true);

CREATE POLICY "Board members can create meetings"
  ON public.meetings FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Board members can update meetings"
  ON public.meetings FOR UPDATE TO authenticated USING (true);

-- Meeting attendees
CREATE TABLE public.meeting_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID REFERENCES public.meetings(id) ON DELETE CASCADE NOT NULL,
  member_id UUID REFERENCES public.board_members(id) NOT NULL,
  attended BOOLEAN DEFAULT TRUE,
  UNIQUE(meeting_id, member_id)
);

ALTER TABLE public.meeting_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can manage attendees"
  ON public.meeting_attendees FOR ALL TO authenticated USING (true);

-- Protokoll (meeting minutes)
CREATE TABLE public.protokoll (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID REFERENCES public.meetings(id) ON DELETE CASCADE UNIQUE NOT NULL,
  content JSONB NOT NULL DEFAULT '{}',
  content_html TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  google_drive_url TEXT,
  scrive_document_id TEXT,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.protokoll ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can manage protokoll"
  ON public.protokoll FOR ALL TO authenticated USING (true);

-- Protokoll approvals
CREATE TABLE public.protokoll_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protokoll_id UUID REFERENCES public.protokoll(id) ON DELETE CASCADE NOT NULL,
  member_id UUID REFERENCES public.board_members(id) NOT NULL,
  approved BOOLEAN,
  approved_at TIMESTAMPTZ,
  token TEXT UNIQUE DEFAULT gen_random_uuid()::text NOT NULL,
  UNIQUE(protokoll_id, member_id)
);

ALTER TABLE public.protokoll_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can read approvals"
  ON public.protokoll_approvals FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone with token can approve"
  ON public.protokoll_approvals FOR UPDATE USING (true);

CREATE POLICY "Board members can create approvals"
  ON public.protokoll_approvals FOR INSERT TO authenticated WITH CHECK (true);

-- Documents
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  file_url TEXT,
  file_size INTEGER,
  mime_type TEXT,
  google_drive_id TEXT,
  folder_path TEXT,
  year INTEGER DEFAULT EXTRACT(year FROM NOW()),
  uploaded_by UUID REFERENCES public.board_members(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Board members can manage documents"
  ON public.documents FOR ALL TO authenticated USING (true);

-- Trigger: auto-create board_member on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.board_members (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'ledamot')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: update updated_at on protokoll
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER protokoll_updated_at
  BEFORE UPDATE ON public.protokoll
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
