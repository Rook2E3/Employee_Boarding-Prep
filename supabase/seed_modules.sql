-- ============================================================
-- Seed 4 Modules & 16 Quizzes
-- Run in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- Optional: remove old sample module if present so only these 4 exist cleanly
delete from public.modules where id = '00000000-0000-0000-0000-000000000001';

-- Clear and re-insert these 4 modules safely
delete from public.modules where id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
);

-- 1. Insert the 4 Modules
INSERT INTO public.modules (id, title, content, order_index) VALUES
('11111111-1111-1111-1111-111111111111', 'Corporate Culture & Communication', 
'Welcome to the company. Corporate culture defines how we interact, collaborate, and represent the organization. Professional communication is the cornerstone of this culture. When writing an email, always use a clear subject line, keep the body concise, and maintain a formal yet friendly tone. Avoid using slang or emojis in external communications. For internal communication, tools like Slack or Microsoft Teams are used for quick updates, but official project decisions must be documented in emails or project management tools like Jira. 

If you encounter a problem or are stuck on a task for more than two hours, the expected protocol is to ask for help. You can reach out to a senior colleague or bring it up during the daily stand-up meeting. Never stay silent about a blocker, as it delays the entire team. Remember, professional communication is not just about speaking well; it is about listening actively and ensuring your message is understood without ambiguity.', 1),

('22222222-2222-2222-2222-222222222222', 'Cybersecurity & Social Engineering Awareness', 
'Security is not just about firewalls and passwords; it is heavily dependent on human vigilance. Social engineering is the psychological manipulation of people into performing actions or divulging confidential information. Common tactics include phishing (fake emails asking you to click links or reset passwords), pretexting (creating a false scenario to gain trust, like a fake IT support call), and tailgating (following someone into a secure area without a badge). 

You must always verify the sender of an email before clicking any links or downloading attachments. If the CEO suddenly emails you asking for urgent gift cards or wire transfers, it is almost certainly a phishing attempt. Never share your passwords with anyone, not even IT. If you receive a suspicious message, do not click, do not reply. Instead, report it immediately to the IT Security team using the designated "Report Phishing" button in your email client.', 2),

('33333333-3333-3333-3333-333333333333', 'Time Management & Agile Methodologies', 
'In a corporate environment, managing your time effectively is critical. Most tech companies use Agile methodologies, which rely on iterative progress and continuous feedback. A core component of Agile is the daily stand-up meeting, where each team member briefly states what they did yesterday, what they will do today, and any blockers they are facing. This meeting should last no more than 15 minutes. 

To prioritize your tasks, use the Eisenhower Matrix. Tasks are categorized into four quadrants: Urgent and Important (do immediately), Important but Not Urgent (schedule it), Urgent but Not Important (delegate it), and Neither (delete it). Always track your work in a project management tool like Jira. Update your tickets daily. If you realize a task will take longer than estimated, communicate this to your project manager immediately rather than waiting until the deadline.', 3),

('44444444-4444-4444-4444-444444444444', 'Data Privacy & Professional Ethics', 
'As an intern, you will likely handle sensitive corporate and client data. Data privacy laws (like GDPR) and Non-Disclosure Agreements (NDAs) require you to protect Personally Identifiable Information (PII). PII includes names, addresses, phone numbers, and financial data. You must never store company data on personal devices, email it to your personal accounts, or upload it to unauthorized public cloud services. Always use the company-provided VPN and secure servers when working remotely.

Professional ethics also extend to how you handle gifts and conflicts of interest. Accepting expensive gifts from clients can be seen as bribery. If a client offers you a gift, politely decline and report it to HR. A conflict of interest occurs when your personal interests interfere with your professional duties—such as working a side job for a competitor. If you are unsure about an ethical situation, always consult the HR department or your supervisor before taking action.', 4);

-- 2. Insert the 16 Quizzes (4 per module)
INSERT INTO public.quizzes (module_id, question, options, correct_answer) VALUES
('11111111-1111-1111-1111-111111111111', 'How long should you struggle with a problem before asking for help?', '["10 minutes", "30 minutes", "More than two hours", "At the end of the week"]', 'More than two hours'),
('11111111-1111-1111-1111-111111111111', 'What tool is recommended for quick internal updates?', '["Slack or Microsoft Teams", "Fax", "Personal Gmail", "Facebook Messenger"]', 'Slack or Microsoft Teams'),
('11111111-1111-1111-1111-111111111111', 'You need to make an official decision about a project feature. Where should this be documented?', '["In a quick Slack message", "In an email or project management tool like Jira", "Verbally in the hallway", "On a sticky note at your desk"]', 'In an email or project management tool like Jira'),
('11111111-1111-1111-1111-111111111111', 'Why is it important to mention your blockers in a stand-up meeting?', '["To complain about your colleagues", "To ensure the team is aware and can help resolve it quickly", "To make the meeting longer", "So you can leave work early"]', 'To ensure the team is aware and can help resolve it quickly'),

('22222222-2222-2222-2222-222222222222', 'What is the term for tricking someone into following you into a secure area?', '["Phishing", "Pretexting", "Tailgating", "Spamming"]', 'Tailgating'),
('22222222-2222-2222-2222-222222222222', 'Who should you share your system password with?', '["The IT Department", "Your Manager", "Nobody", "Your Intern colleague"]', 'Nobody'),
('22222222-2222-2222-2222-222222222222', 'You get an email from the CEO asking for an urgent wire transfer. What should you do?', '["Do it immediately to show you are a fast worker", "Reply asking for the bank details", "Report it to IT Security as a likely phishing attempt", "Forward it to your friends"]', 'Report it to IT Security as a likely phishing attempt'),
('22222222-2222-2222-2222-222222222222', 'Why do attackers use social engineering instead of just hacking the network?', '["It is more fun for them", "It is often easier to trick a human than bypass technical security systems", "They do not know how to code", "To test the company Wi-Fi"]', 'It is often easier to trick a human than bypass technical security systems'),

('33333333-3333-3333-3333-333333333333', 'What is the maximum recommended duration for a daily stand-up meeting?', '["15 minutes", "1 hour", "2 hours", "Half a day"]', '15 minutes'),
('33333333-3333-3333-3333-333333333333', 'Which task should you "Delegate" according to the Eisenhower Matrix?', '["Urgent and Important", "Important but Not Urgent", "Urgent but Not Important", "Neither Urgent nor Important"]', 'Urgent but Not Important'),
('33333333-3333-3333-3333-333333333333', 'You realize a Jira ticket will take 3 days instead of the estimated 1 day. What is the best action?', '["Work overtime silently to meet the deadline", "Communicate the delay to your project manager immediately", "Mark the ticket as done and ignore the quality", "Blame the tools"]', 'Communicate the delay to your project manager immediately'),
('33333333-3333-3333-3333-333333333333', 'Why is updating your Jira tickets daily considered a best practice?', '["It fills up the database", "It provides visibility to the team on your current progress", "It makes your manager happy", "It is required by the law"]', 'It provides visibility to the team on your current progress'),

('44444444-4444-4444-4444-444444444444', 'What does PII stand for?', '["Personal Internet Information", "Personally Identifiable Information", "Private Internal Identity", "Public Information Index"]', 'Personally Identifiable Information'),
('44444444-4444-4444-4444-444444444444', 'You need to work from home. How should you securely access company files?', '["By emailing the files to yourself", "By using a USB drive", "By using the company-provided VPN", "By uploading to Google Drive"]', 'By using the company-provided VPN'),
('44444444-4444-4444-4444-444444444444', 'A client offers you a $100 gift card for your hard work. What should you do?', '["Accept it and say thank you", "Politely decline and report it to HR", "Ask for cash instead", "Share it with your manager"]', 'Politely decline and report it to HR'),
('44444444-4444-4444-4444-444444444444', 'Which of the following is an example of a "Conflict of Interest"?', '["Disagreeing with your manager", "Working a side job for a direct competitor", "Asking for a raise", "Taking a sick day"]', 'Working a side job for a direct competitor');
