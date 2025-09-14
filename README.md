# 🚗 Decentralized Ride-Sharing Safety System

Welcome to a blockchain-based solution for enhancing ride-sharing safety! This project leverages the Stacks blockchain and Clarity smart contracts to create a decentralized system that verifies driver identities, tracks rides, manages passenger feedback, resolves disputes, and maintains a transparent driver reputation system. The goal is to ensure passenger safety by providing verifiable, tamper-proof driver credentials and ride histories.

## ✨ Features

🔍 **Verified Driver IDs**: Drivers register with a unique blockchain-based ID, verified through cryptographic signatures.  
🛡️ **Immutable Ride Records**: Every ride is logged on the blockchain, ensuring transparency and accountability.  
⭐ **Passenger Feedback System**: Passengers can submit ratings and reviews, stored immutably for trust.  
⚖️ **Dispute Resolution**: A decentralized mechanism to handle disputes between drivers and passengers.  
🏅 **Reputation System**: Drivers earn reputation scores based on verified rides and feedback.  
🔐 **Secure Data Access**: Only authorized parties can access sensitive ride or driver data.

## 🛠 How It Works

### For Drivers
- **Register**: Submit identity details and a cryptographic signature to the `driver-registry` contract to receive a unique driver ID.
- **Verification**: Use the `driver-verification` contract to verify credentials through an off-chain authority (e.g., DMV or third-party verifier) and record the result on-chain.
- **Ride Logging**: Log ride details (start time, end time, passenger ID) using the `ride-tracker` contract.
- **Reputation**: Earn reputation points via the `reputation-system` contract based on completed rides and passenger feedback.

### For Passengers
- **Verify Driver**: Use the `driver-verification` contract to confirm a driver’s credentials before booking a ride.
- **Submit Feedback**: After a ride, use the `passenger-feedback` contract to submit ratings and comments.
- **Raise Disputes**: If an issue arises, use the `dispute-resolution` contract to file a complaint, which is reviewed by a decentralized panel.

### For Verifiers
- **Check Records**: Access immutable ride logs and driver details via the `ride-tracker` and `driver-registry` contracts.
- **Resolve Disputes**: Participate in dispute resolution as a panel member through the `dispute-resolution` contract.

## 📑 Smart Contracts

1. **driver-registry.clar**  
   - Manages driver registration and stores identity details (e.g., name, license hash, public key).  
   - Ensures unique driver IDs and prevents duplicate registrations.

2. **driver-verification.clar**  
   - Verifies driver credentials by checking cryptographic signatures from trusted off-chain authorities.  
   - Stores verification status on-chain.

3. **ride-tracker.clar**  
   - Logs ride details (e.g., driver ID, passenger ID, start/end time, distance).  
   - Ensures immutable ride history for transparency.

4. **passenger-feedback.clar**  
   - Allows passengers to submit ratings (1-5 stars) and comments after a ride.  
   - Prevents tampering and ensures feedback is tied to a verified ride.

5. **dispute-resolution.clar**  
   - Enables passengers to file disputes with evidence (e.g., ride ID, description).  
   - Uses a decentralized panel of verifiers to vote on resolutions.

6. **reputation-system.clar**  
   - Calculates and updates driver reputation scores based on completed rides and feedback.  
   - Provides public access to driver reputation for passenger trust.

## 🚀 Getting Started

### Prerequisites
- **Stacks Blockchain**: Deploy contracts on the Stacks network.  
- **Clarity**: Use the Clarity smart contract language (install the Clarity CLI).  
- **Wallet**: A Stacks-compatible wallet (e.g., Hiro Wallet) for interacting with contracts.  
- **Node.js**: For front-end integration (optional).

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/ride-sharing-safety.git
   ```
2. Install Clarity CLI:
   ```bash
   npm install -g @stacks/clarity
   ```
3. Deploy contracts to the Stacks testnet using the Clarity CLI.

### Usage
1. **Register a Driver**:
   - Call `register-driver` in `driver-registry.clar` with driver details and a signed license hash.
2. **Verify a Driver**:
   - Use `verify-driver` in `driver-verification.clar` to confirm credentials with a trusted signature.
3. **Log a Ride**:
   - Call `log-ride` in `ride-tracker.clar` with ride details after completion.
4. **Submit Feedback**:
   - Passengers call `submit-feedback` in `passenger-feedback.clar` with a ride ID, rating, and comment.
5. **File a Dispute**:
   - Use `file-dispute` in `dispute-resolution.clar` to report issues, followed by `vote-on-dispute` for resolution.
6. **Check Reputation**:
   - Query `get-reputation` in `reputation-system.clar` to view a driver’s score.

## 🧪 Example Workflow
1. A driver registers with their license hash and public key.
2. An off-chain authority verifies the driver, and the result is recorded on-chain.
3. The driver completes a ride, logging it via `ride-tracker`.
4. The passenger submits a 5-star rating using `passenger-feedback`.
5. If a dispute arises, the passenger files a complaint, and verifiers resolve it via `dispute-resolution`.
6. The driver’s reputation updates automatically in `reputation-system`.

## 📜 License
MIT License - feel free to fork and build upon this project!