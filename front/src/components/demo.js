import React, { Fragment, useState } from "react";
import './BuyPage.css';


const BuyPage = () => {
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const onSubmitForm = async e => {
    e.preventDefault();

    try {
      const body = {
        customerName,
        email,
        phone,
        amount,
        description
      };

      const response = await fetch("http://localhost:5050/ssl", { 
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      console.log('Data received:', data);

      if (data.url) {
        window.location.href = data.url; 
      } else {
        console.error('No URL returned from server');
      }
    } catch (err) {
      console.error('Error occurred:', err);
    }
  };

  return (
    <Fragment> 
      <h2 className="title">Buy a Product</h2>
      <form className="form" onSubmit={onSubmitForm}>
        <input
          type="text"
          className="todo-input"
          placeholder="Customer Name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          required
        />
        <input
          type="email"
          className="todo-input"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          className="todo-input"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        <input
          type="number"
          className="todo-input"
          placeholder="Amount (BDT)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <input
          type="text"
          className="todo-input"
          placeholder="Product Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        <button className="submit-btn" type="submit">
          Pay Now
        </button>
      </form>
    </Fragment>
  );
};

export default BuyPage;
