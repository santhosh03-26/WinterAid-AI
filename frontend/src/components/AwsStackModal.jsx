import { Cloud, Database, Globe, Server, Sparkles } from 'lucide-react';
import ModalDialog from './ModalDialog';

export default function AwsStackModal({ open, onClose, health }) {
  const layers = [
    {
      icon: Globe,
      title: 'React + Tailwind CSS Frontend',
      desc: 'Warm, accessible UI using native <dialog>, semantic <search>, and modern form validation.',
      status: 'Active',
    },
    {
      icon: Cloud,
      title: 'AWS API Gateway (HTTP API v2)',
      desc: 'RESTful JSON routes with CORS preflight for /shelters, /donations, /match, and /ai/*.',
      status: health?.runtime === 'aws-lambda' ? 'Connected' : 'Local Adapter',
    },
    {
      icon: Server,
      title: 'Python AWS Lambda',
      desc: 'Single unified handler (backend/lambda_handler.py) running Python 3.13 with atomic workflows.',
      status: health?.runtime || 'Checking…',
    },
    {
      icon: Database,
      title: 'AWS DynamoDB',
      desc: '3 PAY_PER_REQUEST tables (Shelters, Needs w/ shelterId GSI, Donations) with atomic counters.',
      status: health?.database || 'Checking…',
    },
    {
      icon: Sparkles,
      title: 'Amazon Bedrock',
      desc: `Converse API using ${health?.bedrockModelId || 'Claude 3 Haiku'} for item parsing, matching, and briefings.`,
      status: health?.aiEngine || 'Checking…',
    },
  ];

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="AWS Architecture &amp; Live Status"
      subtitle="Full serverless stack defined in infra/template.yaml (AWS SAM)"
    >
      <div className="space-y-3">
        {layers.map((layer) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.title}
              className="flex items-start gap-3.5 rounded-xl border border-[#E5DFD5] bg-[#FBF8F3] p-3.5"
            >
              <div className="w-9 h-9 rounded-lg bg-white border border-[#E5DFD5] flex items-center justify-center text-[#2C5E4F] shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#1F2421]">{layer.title}</p>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF3EF] text-[#234B3E] border border-[#C6DFD4]">
                    {layer.status}
                  </span>
                </div>
                <p className="text-xs text-[#4E5952] mt-1">{layer.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-5 rounded-xl bg-[#1F2421] text-[#FBF8F3] p-4 text-xs font-mono leading-relaxed">
        <p className="text-[#9AA59F] mb-1"># Deploy to AWS with SAM CLI:</p>
        <p>cd infra &amp;&amp; sam build &amp;&amp; sam deploy --guided</p>
      </div>
    </ModalDialog>
  );
}
