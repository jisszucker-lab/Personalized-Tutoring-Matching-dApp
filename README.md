# 📚 Personalized Tutoring Matching dApp

Welcome to a decentralized platform that revolutionizes education by connecting students with verified tutors! This Web3 project addresses real-world challenges in tutoring, such as finding qualified experts, verifying credentials, ensuring fair payments, and building trust through transparent reviews. Built on the Stacks blockchain using Clarity smart contracts, it enables secure matching, session management, and token-based payments upon successful completion.

## ✨ Features

🔍 Search and match with tutors based on subjects, expertise levels, and availability  
✅ Verify tutor credentials through blockchain-attested proofs (e.g., certificates or NFTs)  
📅 Book and schedule tutoring sessions with calendar integration  
💰 Pay via custom tokens (e.g., TUTOR tokens) held in escrow until session completion  
⭐ Leave ratings and reviews to build reputation scores  
⚖️ Dispute resolution for unfair sessions or no-shows  
🔒 Immutable records for all interactions to prevent fraud  
📈 Analytics dashboard for tutors to track earnings and performance  

## 🛠 How It Works

This dApp leverages 8 Clarity smart contracts to create a seamless, trustless ecosystem. Here's a high-level overview:

### Smart Contracts Overview
1. **UserRegistry.clar**: Handles registration for tutors and students, storing profiles with STX addresses, bios, and basic verification.  
2. **TutorVerification.clar**: Allows tutors to submit and verify expertise proofs (e.g., hashed certificates or NFT links), with admin or oracle approval for authenticity.  
3. **MatchingEngine.clar**: Enables students to search tutors by criteria (subject, rating, price) and propose matches; tutors accept or decline.  
4. **SessionBooking.clar**: Manages session scheduling, including time slots, duration, and pricing; creates unique session IDs.  
5. **PaymentEscrow.clar**: Holds student payments in escrow using fungible tokens; releases funds to tutors upon confirmed completion.  
6. **TokenContract.clar**: Implements a SIP-10 fungible token (TUTOR) for payments, with minting, burning, and transfer functions.  
7. **ReviewSystem.clar**: Allows post-session reviews and ratings; calculates aggregated reputation scores for users.  
8. **DisputeResolution.clar**: Facilitates disputes with voting or oracle-based resolution; refunds or penalizes as needed.

**For Students**  
- Register via UserRegistry and browse tutors using MatchingEngine.  
- Book a session with SessionBooking, depositing tokens into PaymentEscrow.  
- After the session, confirm completion to release payment, then leave a review via ReviewSystem.  
- If issues arise, initiate a dispute through DisputeResolution.

**For Tutors**  
- Register and verify expertise with TutorVerification.  
- Accept matches, conduct sessions, and confirm completion to claim tokens.  
- Build reputation through reviews and track earnings.

**Token Flow**  
- Students buy or mint TUTOR tokens.  
- Payments are escrowed during booking and released only when both parties confirm session success (or resolved via dispute).  

This setup solves key problems like unverified tutors, payment scams, and mismatched expectations by using blockchain for transparency and automation. Get started by deploying the contracts on Stacks and building a frontend with React or Svelte!