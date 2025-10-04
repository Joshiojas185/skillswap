const express = require('express');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const cors = require("cors");
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database pool (matches your DB_NAME=skillswap4)
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'skillswap5',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Google OAuth client
const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
);

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

const generateToken = (user) => {
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '100d' });
};

// Authentication middleware
async function authenticateToken(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token required' });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const [users] = await pool.execute('SELECT * FROM User WHERE id = ?', [decoded.id]);
        if (users.length === 0) return res.status(403).json({ error: 'Invalid token' });
        req.user = users[0];
        next();
    } catch (error) {
        res.status(403).json({ error: 'Invalid token' });
    }
}

// Helper: Sanitize text input
function sanitizeText(text) {
    return (text || '').trim().substring(0, 1000);
}

// Helper: Update user reputation
async function updateReputation(userId) {
    try {
        const [rows] = await pool.execute(
            'SELECT AVG(rating) as avg FROM Feedback WHERE to_user_id = ? AND rating IS NOT NULL',
            [userId]
        );
        const rep = rows[0]?.avg || 0;
        await pool.execute('UPDATE User SET reputation = ? WHERE id = ?', [parseFloat(rep).toFixed(2), userId]);
    } catch (error) {
        console.error('Reputation update error:', error);
    }
}

// Helper: Create notification
async function createNotification(userId, type, title, message, relatedId = null) {
    try {
        await pool.execute(
            'INSERT INTO Notifications (user_id, type, title, message, related_id) VALUES (?, ?, ?, ?, ?)',
            [userId, type, title, message, relatedId]
        );
    } catch (error) {
        console.error('Notification creation error:', error);
    }
}
app.get('/hi', (req, res) => {
    res.send("Hello")
})
// ===== AUTHENTICATION ROUTES =====
app.post('/api/auth/google', async (req, res) => {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Authorization code required' });

    try {
        const { tokens } = await client.getToken({ code, redirect_uri: 'postmessage' });
        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const { sub: googleId, email, name, picture } = ticket.getPayload();

        let user;
        const [users] = await pool.execute('SELECT * FROM User WHERE googleId = ? OR email = ?', [googleId, email]);

        if (users.length === 0) {
            const [result] = await pool.execute(
                'INSERT INTO User (googleId, email, name, picture, role) VALUES (?, ?, ?, ?, "user")',
                [googleId, email, name, picture]
            );
            user = { id: result.insertId, email, name, picture, bio: null, reputation: 0.00, role: 'user' };
        } else {
            user = users[0];
            await pool.execute('UPDATE User SET name = ?, picture = ? WHERE id = ?', [name, picture, user.id]);
            user.name = name;
            user.picture = picture;
        }

        const token = generateToken(user);
        res.json({ success: true, user, token });
    } catch (error) {
        console.error('Auth error:', error);
        res.status(401).json({ error: 'Authentication failed' });
    }
});

// ===== USER PROFILE ROUTES =====
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const user = req.user;
        const [postCount] = await pool.execute('SELECT COUNT(*) as count FROM Posts WHERE user_id = ?', [user.id]);
        const [matchCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM Matches WHERE owner_id = ? OR proposer_id = ?',
            [user.id, user.id]
        );
        res.json({
            success: true,
            profile: {
                ...user,
                postCount: postCount[0].count,
                matchCount: matchCount[0].count
            }
        });
    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

app.put('/api/user/profile', authenticateToken, async (req, res) => {
    const { bio } = req.body;
    try {
        await pool.execute('UPDATE User SET bio = ? WHERE id = ?', [sanitizeText(bio), req.user.id]);
        res.json({ success: true, message: 'Profile updated' });
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

app.get('/api/user/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [users] = await pool.execute(
            'SELECT id, name, picture, bio, reputation FROM User WHERE id = ?',
            [id]
        );
        if (users.length === 0) return res.status(404).json({ error: 'User  not found' });
        const [postCount] = await pool.execute('SELECT COUNT(*) as count FROM Posts WHERE user_id = ?', [id]);
        res.json({
            success: true,
            profile: { ...users[0], postCount: postCount[0].count }
        });
    } catch (error) {
        console.error('Public user fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// ===== POSTS ROUTES ===== (Free-text search on Posts table - NO Skills table)
app.post('/api/posts', authenticateToken, async (req, res) => {
    const { offer_skill, want_skill, category, title, description } = req.body;
    if (!offer_skill || !want_skill || !category || !title) {
        return res.status(400).json({ error: 'Missing required fields: offer_skill, want_skill, category, title' });
    }
    if (!['technology', 'sports', 'medicinal', 'entrepreneurship'].includes(category)) {
        return res.status(400).json({ error: 'Invalid category. Must be: technology, sports, medicinal, entrepreneurship' });
    }

    try {
        const [result] = await pool.execute(
            'INSERT INTO Posts (user_id, offer_skill, want_skill, category, title, description) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, sanitizeText(offer_skill), sanitizeText(want_skill), category, sanitizeText(title), sanitizeText(description)]
        );
        res.json({ success: true, postId: result.insertId, message: 'Post created successfully' });
    } catch (error) {
        console.error('Post creation error:', error);
        res.status(500).json({ error: 'Failed to create post' });
    }
});

app.get('/api/posts/my', authenticateToken, async (req, res) => {
    try {
        const [posts] = await pool.execute(
            'SELECT * FROM Posts WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json({ success: true, posts });
    } catch (error) {
        console.error('My posts fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

app.get('/api/posts', async (req, res) => {
    const { category, search } = req.query;
    let query = `
        SELECT p.*, u.name as user_name, u.picture, u.reputation
        FROM Posts p 
        JOIN User u ON p.user_id = u.id 
        WHERE p.status = 'active'
    `;
    const params = [];

    if (category) {
        query += ' AND p.category = ?';
        params.push(category);
    }
    if (search) {
        query += ' AND (LOWER(p.offer_skill) LIKE ? OR LOWER(p.want_skill) LIKE ? OR LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ?)';
        const searchTerm = `%${search.toLowerCase()}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY p.created_at DESC LIMIT 50';

    try {
        const [posts] = await pool.execute(query, params);
        res.json({ success: true, posts });
    } catch (error) {
        console.error('Posts search error:', error);
        res.status(500).json({ error: 'Failed to search posts' });
    }
});

app.get('/api/posts/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [posts] = await pool.execute(`
            SELECT p.*, u.name as user_name, u.picture, u.reputation
            FROM Posts p 
            JOIN User u ON p.user_id = u.id 
            WHERE p.id = ?
        `, [id]);
        if (posts.length === 0) return res.status(404).json({ error: 'Post not found' });
        res.json({ success: true, post: posts[0] });
    } catch (error) {
        console.error('Post fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch post' });
    }
});

app.put('/api/posts/:id/status', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be "active" or "inactive"' });
    }

    try {
        const [posts] = await pool.execute('SELECT user_id FROM Posts WHERE id = ?', [id]);
        if (posts.length === 0) return res.status(404).json({ error: 'Post not found' });
        if (posts[0].user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized to update this post' });

        await pool.execute('UPDATE Posts SET status = ? WHERE id = ?', [status, id]);
        res.json({ success: true, message: 'Post status updated' });
    } catch (error) {
        console.error('Post status update error:', error);
        res.status(500).json({ error: 'Failed to update post status' });
    }
});

// // ===== MATCHES/PROPOSALS ROUTES =====
// app.post('/api/posts/:id/propose', authenticateToken, async (req, res) => {
//     const { id } = req.params;
//     const { proposal_message } = req.body;
//     const proposerId = req.user.id;

//     try {
//         // Get post details and owner
//         const [posts] = await pool.execute(
//             'SELECT user_id, title FROM Posts WHERE id = ? AND status = "active"',
//             [id]
//         );
//         if (posts.length === 0) return res.status(404).json({ error: 'Post not found or inactive' });
//         const ownerId = posts[0].user_id;
//         if (ownerId === proposerId) return res.status(400).json({ error: 'Cannot propose to your own post' });

//         // Check for existing match/proposal between these users (prevents duplicates)
//         const [existing] = await pool.execute(
//             'SELECT id FROM Matches WHERE (proposer_id = ? AND owner_id = ?) OR (proposer_id = ? AND owner_id = ?)',
//             [proposerId, ownerId, ownerId, proposerId]
//         );
//         if (existing.length > 0) {
//             return res.status(400).json({ error: 'A proposal or match already exists between you two' });
//         }

//         // Create proposed match
//         const [result] = await pool.execute(
//             'INSERT INTO Matches (post_id, proposer_id, owner_id, proposal_message, status) VALUES (?, ?, ?, ?, "proposed")',
//             [id, proposerId, ownerId, sanitizeText(proposal_message)]
//         );

//         // Notify post owner
//         await createNotification(
//             ownerId,
//             'proposal',
//             'New Proposal Received',
//             `${req.user.name} proposed a skill swap for your post "${posts[0].title}". Check it out!`,
//             result.insertId
//         );

//         res.json({ success: true, matchId: result.insertId, message: 'Proposal sent successfully' });
//     } catch (error) {
//         console.error('Proposal error:', error);
//         // Handle duplicate entry specifically (from DB unique constraint)
//         if (error.code === 'ER_DUP_ENTRY') {
//             return res.status(400).json({ error: 'A proposal or match already exists between you two' });
//         }
//         res.status(500).json({ error: 'Failed to send proposal' });
//     }
// });



// ===== UPDATED PROPOSALS ROUTE ===== (Allows endless proposals on new posts)
app.post('/api/posts/:id/propose', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { proposal_message } = req.body;
    const proposerId = req.user.id;

    try {
        // Get post details and owner
        const [posts] = await pool.execute(
            'SELECT user_id, title FROM Posts WHERE id = ? AND status = "active"',
            [id]
        );
        if (posts.length === 0) return res.status(404).json({ error: 'Post not found or inactive' });
        const ownerId = posts[0].user_id;
        if (ownerId === proposerId) return res.status(400).json({ error: 'Cannot propose to your own post' });

        // Check for existing proposal on THIS SPECIFIC POST (allows proposals on other posts)
        const [existing] = await pool.execute(
            'SELECT id FROM Matches WHERE post_id = ? AND proposer_id = ?',
            [id, proposerId]
        );
        if (existing.length > 0) {
            return res.status(400).json({ error: 'You already proposed to this post' });
        }

        // Create proposed match (DB unique constraint will catch any edge cases on this post)
        const [result] = await pool.execute(
            'INSERT INTO Matches (post_id, proposer_id, owner_id, proposal_message, status) VALUES (?, ?, ?, ?, "proposed")',
            [id, proposerId, ownerId, sanitizeText(proposal_message)]
        );

        // Notify post owner
        await createNotification(
            ownerId,
            'proposal',
            'New Proposal Received',
            `${req.user.name} proposed a skill swap for your post "${posts[0].title}". Check it out!`,
            result.insertId
        );

        res.json({ success: true, matchId: result.insertId, message: 'Proposal sent successfully' });
    } catch (error) {
        console.error('Proposal error:', error);
        // Handle duplicate entry specifically (from new DB constraint: same post)
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'You already proposed to this post' });
        }
        res.status(500).json({ error: 'Failed to send proposal' });
    }
});

// Accept or reject a proposal
app.put('/api/matches/:id/respond', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;  // 'accepted' or 'rejected'
    if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be "accepted" or "rejected"' });
    }

    try {
        const [matches] = await pool.execute(
            'SELECT post_id, owner_id, proposer_id FROM Matches WHERE id = ? AND status = "proposed"',
            [id]
        );
        if (matches.length === 0) return res.status(404).json({ error: 'Proposed match not found' });
        const match = matches[0];
        if (match.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the post owner can respond to proposals' });

        await pool.execute('UPDATE Matches SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);

        // Notify proposer
        const proposerId = match.proposer_id;
        const notifType = status === 'accepted' ? 'proposal_accepted' : 'proposal_rejected';
        const notifTitle = status === 'accepted' ? 'Proposal Accepted!' : 'Proposal Rejected';
        const notifMessage = status === 'accepted'
            ? `${req.user.name} accepted your proposal! Start chatting to arrange the swap.`
            : `${req.user.name} rejected your proposal. Feel free to propose on another post.`;

        await createNotification(proposerId, notifType, notifTitle, notifMessage, id);

        res.json({ success: true, message: `Proposal ${status}` });
    } catch (error) {
        console.error('Proposal response error:', error);
        res.status(500).json({ error: 'Failed to respond to proposal' });
    }
});

// Get user's matches
app.get('/api/matches', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const [matches] = await pool.execute(`
            SELECT m.*, 
                   p.title as post_title, p.offer_skill, p.want_skill, p.category,
                   CASE WHEN m.owner_id = ? THEN u_proposer.name ELSE u_owner.name END as other_user_name,
                   CASE WHEN m.owner_id = ? THEN u_proposer.picture ELSE u_owner.picture END as other_user_picture,
                   CASE WHEN m.owner_id = ? THEN u_proposer.reputation ELSE u_owner.reputation END as other_user_reputation
            FROM Matches m
            JOIN Posts p ON m.post_id = p.id
            JOIN User u_owner ON m.owner_id = u_owner.id
            JOIN User u_proposer ON m.proposer_id = u_proposer.id
            WHERE m.owner_id = ? OR m.proposer_id = ?
            ORDER BY m.updated_at DESC
        `, [userId, userId, userId, userId, userId]);
        res.json({ success: true, matches });
    } catch (error) {
        console.error('Matches fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch matches' });
    }
});

// // Update match status (complete or cancel)
// app.put('/api/matches/:id/status', authenticateToken, async (req, res) => {
//     const { id } = req.params;
//     const { status } = req.body;


app.put('/api/matches/:id/status', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;  // 'completed' or 'cancelled'
    if (!['completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be "completed" or "cancelled"' });
    }

    try {
        const [matches] = await pool.execute(
            'SELECT owner_id, proposer_id, status FROM Matches WHERE id = ?',
            [id]
        );
        if (matches.length === 0) return res.status(404).json({ error: 'Match not found' });
        const match = matches[0];
        if (match.status !== 'accepted') return res.status(400).json({ error: 'Can only update status for accepted matches' });
        if (match.owner_id !== req.user.id && match.proposer_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to update this match' });
        }

        await pool.execute('UPDATE Matches SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);

        // Notify the other user
        const otherId = match.owner_id === req.user.id ? match.proposer_id : match.owner_id;
        const notifType = status === 'completed' ? 'match_completed' : 'match_cancelled';
        const notifTitle = status === 'completed' ? 'Match Completed!' : 'Match Cancelled';
        const notifMessage = status === 'completed'
            ? `${req.user.name} marked the match as completed. Provide feedback if you'd like!`
            : `${req.user.name} cancelled the match.`;

        await createNotification(otherId, notifType, notifTitle, notifMessage, id);

        if (status === 'completed') {
            // Reputation updates handled in feedback route
        }

        res.json({ success: true, message: `Match ${status}` });
    } catch (error) {
        console.error('Match status update error:', error);
        res.status(500).json({ error: 'Failed to update match status' });
    }
});

// ===== MESSAGES ROUTES ===== (Only for accepted or completed matches)
app.get('/api/matches/:id/messages', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const [matches] = await pool.execute(
            'SELECT owner_id, proposer_id, status FROM Matches WHERE id = ?',
            [id]
        );
        if (matches.length === 0) return res.status(404).json({ error: 'Match not found' });
        const match = matches[0];
        if (!['accepted', 'completed'].includes(match.status)) {
            return res.status(400).json({ error: 'Messages only available for accepted or completed matches' });
        }
        if (match.owner_id !== req.user.id && match.proposer_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to view messages' });
        }

        const [messages] = await pool.execute(`
            SELECT m.*, u.name as sender_name, u.picture as sender_picture
            FROM Messages m 
            JOIN User u ON m.sender_id = u.id 
            WHERE m.match_id = ? 
            ORDER BY m.created_at ASC
        `, [id]);

        // Mark unread messages as read for the current user
        await pool.execute(
            'UPDATE Messages SET is_read = TRUE WHERE match_id = ? AND sender_id != ? AND is_read = FALSE',
            [id, req.user.id]
        );

        res.json({ success: true, messages });
    } catch (error) {
        console.error('Messages fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

app.post('/api/matches/:id/messages', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { message } = req.body;
    if (!message || message.trim().length === 0) {
        return res.status(400).json({ error: 'Message cannot be empty' });
    }

    try {
        const [matches] = await pool.execute(
            'SELECT owner_id, proposer_id, status FROM Matches WHERE id = ?',
            [id]
        );
        if (matches.length === 0) return res.status(404).json({ error: 'Match not found' });
        const match = matches[0];
        if (match.status !== 'accepted') {
            return res.status(400).json({ error: 'Can only send messages in accepted matches' });
        }
        if (match.owner_id !== req.user.id && match.proposer_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to send messages' });
        }

        const [result] = await pool.execute(
            'INSERT INTO Messages (match_id, sender_id, message) VALUES (?, ?, ?)',
            [id, req.user.id, sanitizeText(message)]
        );

        // Notify the other user
        const otherId = match.owner_id === req.user.id ? match.proposer_id : match.owner_id;
        await createNotification(
            otherId,
            'new_message',
            'New Message',
            `You have a new message from ${req.user.name} in your match.`,
            id
        );

        res.json({ success: true, messageId: result.insertId, message: 'Message sent' });
    } catch (error) {
        console.error('Message send error:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// ===== FEEDBACK ROUTES ===== (Only after match is completed)
app.post('/api/matches/:id/feedback', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5 || !Number.isInteger(Number(rating))) {
        return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
    }

    try {
        const [matches] = await pool.execute(
            'SELECT owner_id, proposer_id, status FROM Matches WHERE id = ?',
            [id]
        );
        if (matches.length === 0) return res.status(404).json({ error: 'Match not found' });
        const match = matches[0];
        if (match.status !== 'completed') {
            return res.status(400).json({ error: 'Feedback can only be submitted for completed matches' });
        }
        if (match.owner_id !== req.user.id && match.proposer_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to provide feedback' });
        }

        const toUserId = match.owner_id === req.user.id ? match.proposer_id : match.owner_id;
        const fromUserId = req.user.id;

        // Check if feedback already exists from this user
        const [existing] = await pool.execute(
            'SELECT id FROM Feedback WHERE match_id = ? AND from_user_id = ?',
            [id, fromUserId]
        );
        if (existing.length > 0) return res.status(400).json({ error: 'Feedback already submitted for this match' });

        await pool.execute(
            'INSERT INTO Feedback (match_id, from_user_id, to_user_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
            [id, fromUserId, toUserId, parseInt(rating), sanitizeText(comment)]
        );

        // Update recipient's reputation
        await updateReputation(toUserId);

        res.json({ success: true, message: 'Feedback submitted successfully' });
    } catch (error) {
        console.error('Feedback error:', error);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
});

// ===== NOTIFICATIONS ROUTES =====
app.get('/api/notifications', authenticateToken, async (req, res) => {
    try {
        const [notifications] = await pool.execute(
            'SELECT * FROM Notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
            [req.user.id]
        );
        res.json({ success: true, notifications });
    } catch (error) {
        console.error('Notifications fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const [notifs] = await pool.execute(
            'SELECT id FROM Notifications WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );
        if (notifs.length === 0) return res.status(404).json({ error: 'Notification not found' });

        await pool.execute('UPDATE Notifications SET is_read = TRUE WHERE id = ? AND user_id = ?', [id, req.user.id]);
        res.json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
        console.error('Notification read error:', error);
        res.status(500).json({ error: 'Failed to update notification' });
    }
});

app.put('/api/notifications/read-all', authenticateToken, async (req, res) => {
    try {
        await pool.execute('UPDATE Notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE', [req.user.id]);
        res.json({ success: true, message: 'All notifications marked as read' });
    } catch (error) {
        console.error('Read all notifications error:', error);
        res.status(500).json({ error: 'Failed to update notifications' });
    }
});

// ===== DASHBOARD ROUTES ===== (Simple stats)
app.get('/api/dashboard', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        // Active posts count
        const [activePosts] = await pool.execute(
            'SELECT COUNT(*) as count FROM Posts WHERE user_id = ? AND status = "active"',
            [userId]
        );

        // Matches by status
        const [matches] = await pool.execute(
            `SELECT 
                SUM(CASE WHEN status = 'proposed' THEN 1 ELSE 0 END) as proposed,
                SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'rejected' OR status = 'cancelled' THEN 1 ELSE 0 END) as closed
             FROM Matches WHERE owner_id = ? OR proposer_id = ?`,
            [userId, userId]
        );

        // Unread notifications
        const [unreadNotifs] = await pool.execute(
            'SELECT COUNT(*) as count FROM Notifications WHERE user_id = ? AND is_read = FALSE',
            [userId]
        );

        // Recent activity (last 5 notifications)
        const [recentActivity] = await pool.execute(
            'SELECT * FROM Notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
            [userId]
        );

        res.json({
            success: true,
            dashboard: {
                activePosts: activePosts[0].count,
                matches: matches[0],
                unreadNotifications: unreadNotifs[0].count,
                recentActivity
            }
        });
    } catch (error) {
        console.error('Dashboard fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
});

// ===== HEALTH CHECK ROUTE =====
app.get('/api/health', async (req, res) => {
    try {
        const [connection] = await pool.execute('SELECT 1 as healthy');
        if (connection[0].healthy === 1) {
            res.json({
                success: true,
                message: 'Server and database are healthy',
                timestamp: new Date().toISOString(),
                version: '1.0.0'
            });
        }
    } catch (error) {
        console.error('Health check error:', error);
        res.status(500).json({ success: false, error: 'Database connection failed' });
    }
});

// ===== GLOBAL ERROR HANDLER ===== (Catch-all for unhandled errors)
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

// ===== 404 HANDLER ===== (For unmatched routes)
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// const HOST ='10.33.0.41';

// ===== START SERVER =====
app.listen(PORT, async () => {
    try {
        // Test DB connection on startup
        await pool.getConnection();
        console.log(`🚀 SkillSwap API server running on port ${PORT}`);
        console.log(`📊 Database: ${process.env.DB_NAME || 'skillswap4'}`);
        console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
        console.log(`📝 Test auth first, then create posts and propose!`);
    } catch (error) {
        console.error('Failed to connect to database on startup:', error);
        process.exit(1);
    }
});

// Graceful shutdown (optional - for production)
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing server...');
    await pool.end();
    process.exit(0);
});