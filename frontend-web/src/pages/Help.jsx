import { useState } from 'react';
import { 
  HelpCircle, 
  Book, 
  MessageCircle, 
  Mail, 
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
  Mic,
  Navigation,
  Music,
  Shield
} from 'lucide-react';

const faqs = [
  {
    category: 'Voice Commands',
    icon: Mic,
    questions: [
      {
        q: "How do I activate voice commands?",
        a: "Simply say 'Hey Navexa' followed by your command. Make sure voice assistant is enabled in your preferences. You can also tap the microphone button in the mobile app."
      },
      {
        q: "What voice commands are supported?",
        a: "NavexaAI supports navigation commands ('Navigate to...', 'Take me to...'), music commands ('Play music', 'Skip song'), and various conversational queries about weather, traffic, and more."
      },
      {
        q: "Can I change the wake word?",
        a: "Yes! Go to Preferences > Voice Settings and select your preferred wake word from the available options."
      },
    ]
  },
  {
    category: 'Navigation',
    icon: Navigation,
    questions: [
      {
        q: "How do I start navigation?",
        a: "You can start navigation by saying 'Navigate to [destination]' or by entering your destination in the navigation screen of the mobile app."
      },
      {
        q: "Does NavexaAI work offline?",
        a: "Basic navigation features work offline if you've downloaded maps for your region. However, real-time traffic and AI features require an internet connection."
      },
      {
        q: "How do I save favorite locations?",
        a: "Tap the star icon next to any location in search results or after navigating somewhere. Saved places appear in your profile for quick access."
      },
    ]
  },
  {
    category: 'Music & Media',
    icon: Music,
    questions: [
      {
        q: "How do I connect Spotify?",
        a: "Go to Preferences > Media Settings and tap 'Connect Spotify'. You'll be redirected to log in with your Spotify account. Premium features require a Spotify Premium subscription."
      },
      {
        q: "Can I control music with voice?",
        a: "Absolutely! Say commands like 'Play my driving playlist', 'Skip this song', 'Volume up', or 'Pause music'."
      },
    ]
  },
  {
    category: 'Account & Privacy',
    icon: Shield,
    questions: [
      {
        q: "Is my trip data private?",
        a: "Yes, your trip data is encrypted and stored securely. We never share your personal location data with third parties. You can delete your trip history anytime from Settings."
      },
      {
        q: "How do I delete my account?",
        a: "Go to Profile > Settings > Delete Account. This will permanently remove all your data from our servers within 30 days."
      },
    ]
  },
];

function FAQItem({ question, answer }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-gray-700 last:border-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-700/30 transition-colors"
      >
        <span className="text-white font-medium pr-4">{question}</span>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
        )}
      </button>
      {isOpen && (
        <div className="px-4 pb-4">
          <p className="text-gray-300 leading-relaxed">{answer}</p>
        </div>
      )}
    </div>
  );
}

function Help() {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter FAQs based on search
  const filteredFaqs = faqs.map(category => ({
    ...category,
    questions: category.questions.filter(
      q => 
        q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.a.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => category.questions.length > 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white">Help Center</h1>
        <p className="text-gray-400 mt-1">Find answers to common questions</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search for help..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a
          href="#"
          className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-blue-500 transition-colors group"
        >
          <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center mb-4">
            <Book className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">Documentation</h3>
          <p className="text-gray-400 text-sm">Read the full user guide</p>
          <div className="flex items-center gap-1 text-blue-400 text-sm mt-3">
            View docs
            <ExternalLink className="w-4 h-4" />
          </div>
        </a>

        <a
          href="#"
          className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-purple-500 transition-colors group"
        >
          <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center mb-4">
            <MessageCircle className="w-6 h-6 text-purple-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">Live Chat</h3>
          <p className="text-gray-400 text-sm">Chat with our support team</p>
          <div className="flex items-center gap-1 text-purple-400 text-sm mt-3">
            Start chat
            <ExternalLink className="w-4 h-4" />
          </div>
        </a>

        <a
          href="mailto:support@navexaai.com"
          className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-green-500 transition-colors group"
        >
          <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center mb-4">
            <Mail className="w-6 h-6 text-green-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">Email Support</h3>
          <p className="text-gray-400 text-sm">Get help via email</p>
          <div className="flex items-center gap-1 text-green-400 text-sm mt-3">
            Send email
            <ExternalLink className="w-4 h-4" />
          </div>
        </a>
      </div>

      {/* FAQs */}
      <div className="space-y-6">
        {filteredFaqs.map((category) => (
          <div key={category.category} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
            <div className="flex items-center gap-3 p-4 border-b border-gray-700 bg-gray-800">
              <div className="w-8 h-8 bg-gray-700 rounded-lg flex items-center justify-center">
                <category.icon className="w-4 h-4 text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold text-white">{category.category}</h3>
            </div>
            <div>
              {category.questions.map((faq, index) => (
                <FAQItem key={index} question={faq.q} answer={faq.a} />
              ))}
            </div>
          </div>
        ))}

        {filteredFaqs.length === 0 && (
          <div className="text-center py-12">
            <HelpCircle className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No results found for "{searchQuery}"</p>
            <p className="text-gray-500 text-sm mt-1">Try different keywords or contact support</p>
          </div>
        )}
      </div>

      {/* Contact CTA */}
      <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-xl p-6 border border-blue-500/30">
        <div className="text-center">
          <h3 className="text-xl font-semibold text-white mb-2">Still need help?</h3>
          <p className="text-gray-300 mb-4">Our support team is here to assist you 24/7</p>
          <button className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Contact Support
          </button>
        </div>
      </div>
    </div>
  );
}

export default Help;