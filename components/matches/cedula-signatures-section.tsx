"use client";

import { useState } from "react";
import { DigitalSignaturePad } from "./digital-signature-pad";

interface CedulaSignaturesSectionProps {
  headRefName: string | null;
  firstAstName: string | null;
  secondAstName: string | null;
  fourthOffName: string | null;
  homeTeamName: string;
  awayTeamName: string;
  matchId: string;
}

/** Espacio duro: el renglón del nombre queda en blanco sin perder su altura. */
const BLANK_NAME = "\u00a0";

export function CedulaSignaturesSection({
  headRefName,
  firstAstName,
  secondAstName,
  fourthOffName,
  homeTeamName,
  awayTeamName,
}: CedulaSignaturesSectionProps) {
  const [refereeSig, setRefereeSig] = useState<string | null>(null);
  const [homeCapSig, setHomeCapSig] = useState<string | null>(null);
  const [awayCapSig, setAwayCapSig] = useState<string | null>(null);

  return (
    <div className="pt-8 space-y-6">
      {/* Officials Signatures */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center text-xs">
        <div className="flex flex-col items-center">
          <DigitalSignaturePad
            roleName="Árbitro central"
            signatoryName={headRefName ?? "Árbitro central"}
            onSaveSignature={(sig) => setRefereeSig(sig)}
            existingSignatureUrl={refereeSig}
          />
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 truncate w-full mt-1">
            {headRefName ?? BLANK_NAME}
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">Árbitro central</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 truncate w-full mt-auto">
            {firstAstName ?? BLANK_NAME}
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">Primer asistente</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 truncate w-full mt-auto">
            {secondAstName ?? BLANK_NAME}
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">Segundo asistente</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 truncate w-full mt-auto">
            {fourthOffName ?? BLANK_NAME}
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">Cuarto oficial</span>
        </div>
      </div>

      {/* Team Captains Signatures */}
      <div className="grid grid-cols-2 gap-8 text-center text-xs max-w-xl mx-auto pt-2">
        <div className="flex flex-col items-center">
          <DigitalSignaturePad
            roleName={`Capitán ${homeTeamName}`}
            signatoryName={`Delegado ${homeTeamName}`}
            onSaveSignature={(sig) => setHomeCapSig(sig)}
            existingSignatureUrl={homeCapSig}
          />
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 w-full mt-1">
            Capitán / delegado
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">{homeTeamName}</span>
        </div>

        <div className="flex flex-col items-center">
          <DigitalSignaturePad
            roleName={`Capitán ${awayTeamName}`}
            signatoryName={`Delegado ${awayTeamName}`}
            onSaveSignature={(sig) => setAwayCapSig(sig)}
            existingSignatureUrl={awayCapSig}
          />
          <div className="border-t border-gray-800 pt-1 font-medium text-gray-900 w-full mt-1">
            Capitán / delegado
          </div>
          <span className="text-xs text-gray-600 print:text-[10px]">{awayTeamName}</span>
        </div>
      </div>
    </div>
  );
}
