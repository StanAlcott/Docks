import React, { useState, useEffect, useRef } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { formatRelativeTime } from '@/utils/helpers';
import { 
  PaperAirplaneIcon, 
  EmojiHappyIcon, 
  PhotoIcon,
  VideoCameraIcon,
  MicrophoneIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

interface Message {
  id: string;
  sender: {
    id: string;
    username: string;
    avatar: string;
  };
  content: string;
  type: 'text' | 'image' | 'video' | 'audio';
  timestamp: string;
  reactions: { emoji: string; users: string[] }[];
  replyTo?: string;
}

interface ChatSystemProps {
  roomId: string;
  userId: string;
  className?: string;
}

const ChatSystem: React.FC<ChatSystemProps> = ({
  roomId,
  userId,
  className = ''
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { sendMessage, isConnected } = useWebSocket(`ws://localhost:8080/chat/${roomId}`, {
    onMessage: (data) => {
      switch (data.type) {
        case 'message':
          setMessages(prev => [...prev, data.message]);
          break;
        case 'typing':
          setTypingUsers(data.users);
          break;
        case 'reaction':
          setMessages(prev => prev.map(msg => 
            msg.id === data.messageId 
              ? { ...msg, reactions: data.reactions }
              : msg
          ));
          break;
      }
    }
  });

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Load chat history
    const loadMessages = async () => {
      try {
        const response = await fetch(`/api/v1/chat/${roomId}/messages`);
        const data = await response.json();
        if (data.success) {
          setMessages(data.messages);
        }
      } catch (error) {
        console.error('Failed to load messages:', error);
      }
    };

    loadMessages();
  }, [roomId]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !isConnected) return;

    const message: Message = {
      id: Date.now().toString(),
      sender: {
        id: userId,
        username: 'You', // This should come from user context
        avatar: '/images/default-avatar.png'
      },
      content: newMessage.trim(),
      type: 'text',
      timestamp: new Date().toISOString(),
      reactions: [],
      replyTo: replyTo?.id
    };

    sendMessage({
      type: 'message',
      message,
      roomId
    });

    setNewMessage('');
    setReplyTo(null);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    
    if (e.target.value.trim() && !isTyping) {
      setIsTyping(true);
      sendMessage({ type: 'typing', userId, roomId });
      
      setTimeout(() => {
        setIsTyping(false);
        sendMessage({ type: 'stop-typing', userId, roomId });
      }, 3000);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Handle file upload logic here
    console.log('File selected:', file);
  };

  const handleReaction = (messageId: string, emoji: string) => {
    sendMessage({
      type: 'reaction',
      messageId,
      emoji,
      userId,
      roomId
    });
  };

  const handleReply = (message: Message) => {
    setReplyTo(message);
  };

  const emojis = ['😀', '😍', '👍', '👎', '❤️', '😂', '😮', '😢', '😡', '🎉'];

  return (
    <div className={`flex flex-col h-full bg-white rounded-lg shadow-lg ${className}`}>
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
            <span className="text-white font-semibold">#</span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">General Chat</h3>
            <p className="text-sm text-gray-500">
              {isConnected ? `${messages.length} messages` : 'Connecting...'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-xs text-gray-500">
            {isConnected ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className="flex space-x-3">
            <img
              src={message.sender.avatar}
              alt={message.sender.username}
              className="w-8 h-8 rounded-full"
            />
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-gray-900">
                  {message.sender.username}
                </span>
                <span className="text-xs text-gray-500">
                  {formatRelativeTime(message.timestamp)}
                </span>
              </div>
              
              {message.replyTo && (
                <div className="ml-4 p-2 bg-gray-100 rounded text-sm text-gray-600 border-l-2 border-gray-300">
                  Replying to: {messages.find(m => m.id === message.replyTo)?.content}
                </div>
              )}
              
              <p className="text-gray-800 mt-1">{message.content}</p>
              
              {/* Reactions */}
              {message.reactions.length > 0 && (
                <div className="flex space-x-1 mt-2">
                  {message.reactions.map((reaction, index) => (
                    <button
                      key={index}
                      onClick={() => handleReaction(message.id, reaction.emoji)}
                      className="flex items-center space-x-1 px-2 py-1 bg-gray-100 rounded-full text-sm hover:bg-gray-200"
                    >
                      <span>{reaction.emoji}</span>
                      <span>{reaction.users.length}</span>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Message Actions */}
              <div className="flex space-x-2 mt-2">
                <button
                  onClick={() => handleReply(message)}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Reply
                </button>
                <div className="flex space-x-1">
                  {emojis.slice(0, 5).map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => handleReaction(message.id, emoji)}
                      className="text-xs hover:bg-gray-100 rounded px-1"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <div className="flex space-x-1">
              <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" />
              <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
              <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
            </div>
            <span>
              {typingUsers.length === 1 
                ? `${typingUsers[0]} is typing...`
                : `${typingUsers.length} users are typing...`
              }
            </span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-500">Replying to:</span>
              <span className="text-sm text-gray-700">{replyTo.content}</span>
            </div>
            <button
              onClick={() => setReplyTo(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-end space-x-2">
          <div className="flex-1">
            <textarea
              value={newMessage}
              onChange={handleTyping}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={1}
              style={{ minHeight: '40px', maxHeight: '120px' }}
            />
          </div>
          
          <div className="flex items-center space-x-1">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              <PhotoIcon className="w-5 h-5" />
            </button>
            
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              <EmojiHappyIcon className="w-5 h-5" />
            </button>
            
            <button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || !isConnected}
              className="p-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PaperAirplaneIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Emoji Picker */}
        {showEmojiPicker && (
          <div className="mt-2 p-2 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-10 gap-1">
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => {
                    setNewMessage(prev => prev + emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="p-1 hover:bg-gray-200 rounded text-lg"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,audio/*"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
};

export default ChatSystem;
