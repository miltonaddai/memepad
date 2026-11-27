// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./MemepadCoin.sol";
import "./BondingCurve.sol";

/// @title CoinFactory
/// @notice Creates Memepad coins and registers bonding curve pools.
contract CoinFactory {
    BondingCurve public immutable bondingCurve;
    uint256 public creationFee;
    address public feeRecipient;

    event CoinCreated(
        address indexed coin,
        address indexed creator,
        string name,
        string symbol,
        string metadataCid
    );

    event CreationFeeUpdated(uint256 fee);
    event FeeRecipientUpdated(address indexed recipient);

    constructor(address bondingCurve_, address feeRecipient_, uint256 creationFee_) {
        require(bondingCurve_ != address(0), "Invalid curve");
        require(feeRecipient_ != address(0), "Invalid recipient");

        bondingCurve = BondingCurve(payable(bondingCurve_));
        feeRecipient = feeRecipient_;
        creationFee = creationFee_;
    }

    function createCoin(
        string calldata name,
        string calldata symbol,
        string calldata metadataCid
    ) external payable returns (address coin) {
        require(bytes(name).length > 0 && bytes(name).length <= 32, "Invalid name");
        require(bytes(symbol).length > 0 && bytes(symbol).length <= 10, "Invalid symbol");
        require(bytes(metadataCid).length > 0, "Invalid metadata");
        require(msg.value >= creationFee, "Insufficient creation fee");

        if (creationFee > 0) {
            (bool sent, ) = payable(feeRecipient).call{value: creationFee}("");
            require(sent, "Fee transfer failed");
        }

        if (msg.value > creationFee) {
            (bool refundSent, ) = payable(msg.sender).call{value: msg.value - creationFee}("");
            require(refundSent, "Refund failed");
        }

        MemepadCoin newCoin = new MemepadCoin(name, symbol, address(bondingCurve));
        coin = address(newCoin);

        bondingCurve.createPool(coin, msg.sender);

        emit CoinCreated(coin, msg.sender, name, symbol, metadataCid);
    }

    function setCreationFee(uint256 fee) external {
        require(msg.sender == feeRecipient, "Only fee recipient");
        creationFee = fee;
        emit CreationFeeUpdated(fee);
    }

    function setFeeRecipient(address recipient) external {
        require(msg.sender == feeRecipient, "Only fee recipient");
        require(recipient != address(0), "Invalid recipient");
        feeRecipient = recipient;
        emit FeeRecipientUpdated(recipient);
    }
}
